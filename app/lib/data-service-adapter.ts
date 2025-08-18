/**
 * Data Service Adapter
 * Provides a unified interface that can switch between Supabase and local storage
 */

import { LocalStorageManager } from './local-storage-manager';
import { handleSupabaseCall } from './api-error-handler';
import { supabase } from './supabase';
import type { 
  Project, 
  Document, 
  Character, 
  Location, 
  Profile 
} from './database.types';

export interface DataServiceAdapter {
  // Project operations
  getUserProjects(userId: string): Promise<Project[]>;
  getProject(projectId: string): Promise<Project | null>;
  createProject(userId: string, projectData: Omit<Project, 'id' | 'user_id' | 'created_at' | 'updated_at'>): Promise<Project>;
  updateProject(projectId: string, updates: Partial<Project>): Promise<Project>;
  deleteProject(projectId: string): Promise<void>;

  // Document operations
  getProjectDocuments(projectId: string): Promise<Document[]>;
  getDocument(documentId: string): Promise<Document | null>;
  createDocument(documentData: Omit<Document, 'id' | 'created_at' | 'updated_at' | 'word_count'>): Promise<Document>;
  updateDocument(documentId: string, updates: Partial<Document>): Promise<Document>;
  deleteDocument(documentId: string): Promise<void>;
  autoSaveDocument(documentId: string, content: string): Promise<void>;

  // Character operations
  getProjectCharacters(projectId: string): Promise<Character[]>;
  createCharacter(characterData: Omit<Character, 'id' | 'created_at' | 'updated_at'>): Promise<Character>;
  updateCharacter(characterId: string, updates: Partial<Character>): Promise<Character>;
  deleteCharacter(characterId: string): Promise<void>;

  // Location operations
  getProjectLocations(projectId: string): Promise<Location[]>;
  createLocation(locationData: Omit<Location, 'id' | 'created_at' | 'updated_at'>): Promise<Location>;
  updateLocation(locationId: string, updates: Partial<Location>): Promise<Location>;
  deleteLocation(locationId: string): Promise<void>;

  // Profile operations (if supported)
  getProfile?(userId: string): Promise<Profile | null>;
  updateProfile?(userId: string, updates: Partial<Profile>): Promise<Profile | null>;

  // Service info
  getServiceInfo(): {
    name: string;
    isOnline: boolean;
    supportsRealtime: boolean;
    supportsAuth: boolean;
  };
}

export class SupabaseDataAdapter implements DataServiceAdapter {
  async getUserProjects(userId: string): Promise<Project[]> {
    const startTime = Date.now();
    
    console.log('🔍 [SUPABASE] Starting getUserProjects for user:', {
      userId,
      timestamp: new Date().toISOString()
    });

    // Validate input
    if (!userId || typeof userId !== 'string') {
      const error = new Error('Invalid userId provided to getUserProjects');
      console.error('❌ [VALIDATION_ERROR]', error.message, { userId });
      throw error;
    }

    const result = await handleSupabaseCall(
      () => supabase
        .from('projects')
        .select('*')
        .eq('user_id', userId)
        .order('updated_at', { ascending: false }),
      { disableCache: true }  // 캐시 비활성화로 항상 최신 데이터 확보
    );

    if (!result.success) {
      const error = result.error;
      console.error('❌ [SUPABASE_ERROR] Failed to get user projects:', {
        userId,
        error: error?.message,
        code: error?.code,
        details: error?.details,
        hint: error?.hint,
        duration: Date.now() - startTime + 'ms'
      });

      // Return empty array instead of throwing to gracefully handle errors
      return [];
    }

    // 🔍 [DEBUG] 현재 데이터베이스 상태 확인
    const rawProjects = result.data || [];
    console.log('🔍 [DB_DEBUG] Retrieved projects from database:', {
      userId,
      projectCount: rawProjects.length,
      duration: Date.now() - startTime + 'ms',
      projectDetails: rawProjects.map(p => ({
        id: p.id,
        title: p.title,
        user_id: p.user_id,
        project_type: p.project_type,
        current_word_count: p.current_word_count,
        updated_at: p.updated_at,
        idEqualsUserId: p.id === p.user_id,
        idEqualsRequestUserId: p.id === userId
      }))
    });

    // 🛡️ [SAFETY] 프로젝트 검증 및 필터링 (개선된 로직)
    const validProjects = [];
    const corruptedProjects = [];
    
    for (const project of rawProjects) {
      // Basic validation - 필수 필드 확인
      if (!project.id || !project.title || !project.user_id) {
        console.warn('🚨 [INCOMPLETE_PROJECT] Project missing required fields:', {
          id: project.id,
          title: project.title,
          user_id: project.user_id,
          hasId: !!project.id,
          hasTitle: !!project.title,
          hasUserId: !!project.user_id
        });
        corruptedProjects.push(project);
        continue;
      }

      // 개선된 데이터 무결성 체크 - 실제 손상 케이스만 감지
      const isActuallyCorrupted = (
        // ID가 유효하지 않은 UUID 형식인 경우
        !project.id || typeof project.id !== 'string' || project.id.length < 10 ||
        // user_id가 유효하지 않은 UUID 형식인 경우  
        !project.user_id || typeof project.user_id !== 'string' || project.user_id.length < 10 ||
        // 제목이 비어있거나 유효하지 않은 경우
        !project.title || typeof project.title !== 'string' || project.title.trim().length === 0
      );
      
      if (isActuallyCorrupted) {
        console.error('🚨 [CORRUPTED_PROJECT] Found genuinely corrupted project:', {
          id: project.id,
          title: project.title,
          user_id: project.user_id,
          created_at: project.created_at,
          reason: 'Invalid data format or missing required fields'
        });
        corruptedProjects.push(project);
        continue;
      }

      // 권한 체크 - 프로젝트가 요청한 사용자 소유인지 확인
      if (project.user_id !== userId) {
        console.warn('🚨 [PERMISSION_ERROR] Project does not belong to requesting user:', {
          projectId: project.id,
          projectUserId: project.user_id,
          requestingUserId: userId,
          title: project.title
        });
        continue;
      }

      // ✅ 프로젝트가 유효함
      console.log('✅ [VALID_PROJECT] Project passed all validation checks:', {
        id: project.id,
        title: project.title,
        user_id: project.user_id,
        idEqualsUserId: project.id === project.user_id, // 로깅용
        idType: typeof project.id,
        userIdType: typeof project.user_id
      });
      
      validProjects.push(project);
    }

    // 🚨 손상된 프로젝트가 발견된 경우 로그 기록 (자동 삭제 비활성화)
    if (corruptedProjects.length > 0) {
      console.warn(`🚨 [DATABASE_CLEANUP] ${corruptedProjects.length} corrupted project(s) found and filtered out.`);
      console.warn('💡 [SUGGESTION] Consider running cleanup script to remove corrupted data.');
      console.warn('⚠️ [AUTO_CLEANUP_DISABLED] Automatic cleanup temporarily disabled to prevent data loss');
      
      // 🔧 자동 정리 비활성화됨 - 로그만 기록
      // this.cleanupCorruptedProjects(userId, corruptedProjects)
      //   .catch(error => console.error('🚨 [CLEANUP_FAILED]', error));
      
      // 대신 상세한 로그만 기록
      corruptedProjects.forEach((project, index) => {
        console.log(`📝 [CORRUPTED_PROJECT_${index + 1}]`, {
          id: project.id,
          title: project.title,
          user_id: project.user_id,
          created_at: project.created_at,
          note: 'Would be deleted by auto-cleanup if enabled'
        });
      });
    }

    console.log(`✅ [FILTERED_PROJECTS] Returning ${validProjects.length} valid projects out of ${rawProjects.length} total`, {
      userId,
      validCount: validProjects.length,
      totalCount: rawProjects.length,
      corruptedCount: corruptedProjects.length,
      duration: Date.now() - startTime + 'ms'
    });

    return validProjects;
  }

  async getProject(projectId: string, userId?: string): Promise<Project | null> {
    console.log('🔍 [SUPABASE_ADAPTER] Getting project:', {
      projectId,
      userId,
      timestamp: new Date().toISOString()
    });

    const result = await handleSupabaseCall(
      () => {
        let query = supabase
          .from('projects')
          .select('*')
          .eq('id', projectId);
        
        // 사용자 ID가 제공되면 권한 검증
        if (userId) {
          query = query.eq('user_id', userId);
          console.log('🔒 [SUPABASE_ADAPTER] Adding user_id filter for security');
        }
        
        return query.single();
      }
    );

    if (!result.success) {
      console.error('❌ [SUPABASE_ADAPTER] Failed to get project:', {
        projectId,
        userId,
        error: result.error?.message,
        errorCode: result.error?.code
      });
      return null;
    }

    console.log('✅ [SUPABASE_ADAPTER] Project retrieved successfully:', {
      projectId: result.data.id,
      title: result.data.title,
      ownerId: result.data.user_id
    });

    return result.data;
  }

  async createProject(userId: string, projectData: Omit<Project, 'id' | 'user_id' | 'created_at' | 'updated_at'>): Promise<Project> {
    console.log('🚀 [CREATE_PROJECT] Starting robust project creation process...');
    
    // 🔧 1단계: 중복 프로젝트 제목 확인 및 수정
    const baseTitle = projectData.title.trim();
    let uniqueTitle = baseTitle;
    let titleSuffix = 1;
    
    console.log('🔍 [DUPLICATE_CHECK] Checking for existing projects with title:', baseTitle);
    
    // 제목 중복 확인 및 고유 제목 생성 (최대 100회 시도)
    const MAX_ATTEMPTS = 100;
    let attempts = 0;
    
    while (attempts < MAX_ATTEMPTS) {
      const result = await handleSupabaseCall(
        () => supabase
          .from('projects')
          .select('id, title')
          .eq('user_id', userId)
          .eq('title', uniqueTitle),
        { disableCache: true }
      );
      
      if (!result.success) {
        console.error('🚨 [DUPLICATE_CHECK_ERROR] Failed to check for duplicates:', result.error?.message);
        break; // 오류 발생 시 루프 종료
      }
      
      const existingProjects = result.data;
      if (!existingProjects || existingProjects.length === 0) {
        console.log('✅ [DUPLICATE_CHECK] No conflicts found for title:', uniqueTitle);
        break; // 중복되지 않는 제목 찾음
      }
      
      attempts++;
      uniqueTitle = `${baseTitle} (${titleSuffix})`;
      titleSuffix++;
      console.log(`🔄 [DUPLICATE_CHECK] Title conflict (attempt ${attempts}/${MAX_ATTEMPTS}), trying:`, uniqueTitle);
      
      // 🚨 안전 장치: 너무 많은 시도 시 에러
      if (attempts >= MAX_ATTEMPTS) {
        console.error('🚨 [DUPLICATE_CHECK_FAILED] Too many duplicate title attempts, aborting');
        throw new Error(`Unable to generate unique title after ${MAX_ATTEMPTS} attempts`);
      }
    }
    
    if (uniqueTitle !== baseTitle) {
      console.log('🔧 [TITLE_FIXED] Changed title from:', baseTitle, 'to:', uniqueTitle);
    }
    
    // 🔧 2단계: 고유 ID 생성
    const projectId = crypto.randomUUID();
    
    console.log('🔍 [SUPABASE] Creating project with unique title:', { 
      userId, 
      projectId, 
      title: uniqueTitle 
    });

    // 🔧 3단계: 강력한 데이터 구조 구성
    const insertData = {
      ...projectData,
      title: uniqueTitle,   // 🔧 고유한 제목 사용
      id: projectId,        // 🔧 ID를 마지막에 배치하여 덮어쓰기 방지
      user_id: userId       // 🔧 user_id도 명시적으로 마지막에 설정
    };
    
    console.log('🔍 [SQL_DEBUG] Data to be inserted:', insertData);
    console.log('🔍 [SQL_DEBUG] Object.keys order:', Object.keys(insertData));

    // 🔧 4단계: INSERT 시도 (SELECT 분리)
    console.log('🔧 [INSERT] Step 1: Inserting project data...');
    const insertResult = await handleSupabaseCall(
      () => supabase
        .from('projects')
        .insert(insertData),
      { disableCache: true }
    );

    if (!insertResult.success) {
      console.error('🚨 [INSERT_ERROR] Failed to insert project:', insertResult.error);
      throw new Error(`Failed to create project: ${insertResult.error?.message}`);
    }

    console.log('✅ [INSERT] Project inserted successfully');

    // 🔧 5단계: 생성된 프로젝트 조회
    console.log('🔧 [SELECT] Step 2: Retrieving created project...');
    const selectResult = await handleSupabaseCall(
      () => supabase
        .from('projects')
        .select('*')
        .eq('id', projectId)
        .single(),
      { disableCache: true }
    );

    if (!selectResult.success || !selectResult.data) {
      console.error('🚨 [SELECT_ERROR] Failed to retrieve created project:', selectResult.error);
      throw new Error('Failed to retrieve created project');
    }

    // Handle potential array wrapping from api-error-handler
    const rawProject = selectResult.data;
    const validatedProject = Array.isArray(rawProject) ? rawProject[0] : rawProject;
    
    console.log('🔍 [SELECT_RESPONSE] Retrieved project:', {
      isArray: Array.isArray(rawProject),
      dataType: typeof rawProject,
      project: {
        id: validatedProject?.id,
        title: validatedProject?.title,
        user_id: validatedProject?.user_id
      }
    });

    // ID 검증: 프로젝트 ID가 제대로 생성되었는지 확인
    if (!validatedProject?.id) {
      throw new Error('Project created but ID is missing from response');
    }

    // 🔧 6단계: 생성된 프로젝트 검증
    console.log('🔍 [VALIDATION] Validating created project...');
    
    // 필수 필드 검증
    if (!validatedProject.title) {
      throw new Error('Project created but title is missing');
    }
    
    if (!validatedProject.user_id) {
      throw new Error('Project created but user_id is missing');  
    }
    
    // ID 검증: 정확한 프로젝트가 생성되었는지 확인
    if (validatedProject.id !== projectId) {
      console.error('🚨 [ID_MISMATCH] Created project ID differs from expected ID:', {
        expected: projectId,
        actual: validatedProject.id,
        title: validatedProject.title,
        user_id: validatedProject.user_id
      });
      throw new Error(`Project ID mismatch: expected ${projectId}, got ${validatedProject.id}`);
    }
    
    // user_id 검증
    if (validatedProject.user_id !== userId) {
      console.error('🚨 [USER_ID_MISMATCH] Project user_id differs from expected:', {
        expected: userId,
        actual: validatedProject.user_id
      });
      throw new Error('Project user_id mismatch');
    }
    
    // 제목 검증
    if (validatedProject.title !== uniqueTitle) {
      console.error('🚨 [TITLE_MISMATCH] Project title differs from expected:', {
        expected: uniqueTitle,
        actual: validatedProject.title
      });
      throw new Error('Project title mismatch');
    }

    // 🔧 추가 안전 검증: ID가 적절한 UUID 형식인지 확인
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(validatedProject.id)) {
      console.error('🚨 [INVALID_UUID] Project ID is not a valid UUID:', validatedProject.id);
      throw new Error('Invalid project ID format received from database');
    }

    console.log('✅ [VALIDATION_COMPLETE] All validations passed successfully');
    console.log('✅ [PROJECT_CREATED] Project created successfully:', {
      id: validatedProject.id,
      title: validatedProject.title,
      user_id: validatedProject.user_id
    });

    return validatedProject;
  }

  /**
   * 🔧 손상된 프로젝트 자동 정리 (백그라운드 실행)
   */
  private async cleanupCorruptedProjects(userId: string, corruptedProjects: any[]): Promise<void> {
    if (corruptedProjects.length === 0) return;
    
    console.log(`🧹 [AUTO_CLEANUP] Starting cleanup of ${corruptedProjects.length} corrupted projects...`);
    
    for (const project of corruptedProjects) {
      try {
        console.log(`🗑️ [AUTO_CLEANUP] Deleting corrupted project: ${project.id} ("${project.title}")`);
        
        const { error } = await supabase
          .from('projects')
          .delete()
          .eq('id', project.id);
          
        if (error) {
          console.error(`❌ [AUTO_CLEANUP] Failed to delete project ${project.id}:`, error.message);
        } else {
          console.log(`✅ [AUTO_CLEANUP] Successfully deleted corrupted project: ${project.id}`);
        }
      } catch (error) {
        console.error(`❌ [AUTO_CLEANUP] Exception while deleting project ${project.id}:`, error);
      }
    }
    
    console.log('🧹 [AUTO_CLEANUP] Cleanup completed');
  }

  async updateProject(projectId: string, updates: Partial<Project>): Promise<Project> {
    const result = await handleSupabaseCall(
      () => supabase
        .from('projects')
        .update(updates)
        .eq('id', projectId)
        .select()
        .single()
    );

    if (!result.success) {
      throw new Error(`Failed to update project: ${result.error?.message}`);
    }

    return result.data;
  }

  async deleteProject(projectId: string): Promise<void> {
    const result = await handleSupabaseCall(
      () => supabase
        .from('projects')
        .delete()
        .eq('id', projectId)
    );

    if (!result.success) {
      throw new Error(`Failed to delete project: ${result.error?.message}`);
    }
  }

  async getProjectDocuments(projectId: string): Promise<Document[]> {
    const result = await handleSupabaseCall(
      () => supabase
        .from('documents')
        .select('*')
        .eq('project_id', projectId)
        .order('order_index', { ascending: true })
    );

    if (!result.success) {
      console.error('Failed to get project documents:', result.error);
      return [];
    }

    return result.data || [];
  }

  async getDocument(documentId: string): Promise<Document | null> {
    const result = await handleSupabaseCall(
      () => supabase
        .from('documents')
        .select('*')
        .eq('id', documentId)
        .single()
    );

    if (!result.success) {
      console.error('Failed to get document:', result.error);
      return null;
    }

    return result.data;
  }

  async createDocument(documentData: Omit<Document, 'id' | 'created_at' | 'updated_at' | 'word_count'>): Promise<Document> {
    const wordCount = this.countWords(documentData.content || '');
    const documentId = crypto.randomUUID();
    
    const insertData = {
      ...documentData,
      id: documentId,
      word_count: wordCount
    };

    // Step 1: INSERT only
    const insertResult = await handleSupabaseCall(
      () => supabase
        .from('documents')
        .insert(insertData),
      { disableCache: true }
    );

    if (!insertResult.success) {
      throw new Error(`Failed to create document: ${insertResult.error?.message}`);
    }

    // Step 2: SELECT the created document
    const selectResult = await handleSupabaseCall(
      () => supabase
        .from('documents')
        .select('*')
        .eq('id', documentId)
        .single(),
      { disableCache: true }
    );

    if (!selectResult.success || !selectResult.data) {
      throw new Error('Failed to retrieve created document');
    }

    return selectResult.data;
  }

  async updateDocument(documentId: string, updates: Partial<Document>): Promise<Document> {
    const updateData = { ...updates };
    
    // Update word count if content changed
    if (updates.content !== undefined) {
      updateData.word_count = this.countWords(updates.content);
    }

    const result = await handleSupabaseCall(
      () => supabase
        .from('documents')
        .update(updateData)
        .eq('id', documentId)
        .select()
        .single()
    );

    if (!result.success) {
      throw new Error(`Failed to update document: ${result.error?.message}`);
    }

    return result.data;
  }

  async deleteDocument(documentId: string): Promise<void> {
    const result = await handleSupabaseCall(
      () => supabase
        .from('documents')
        .delete()
        .eq('id', documentId)
    );

    if (!result.success) {
      throw new Error(`Failed to delete document: ${result.error?.message}`);
    }
  }

  async autoSaveDocument(documentId: string, content: string): Promise<void> {
    // For Supabase, we can implement debounced auto-save
    await this.updateDocument(documentId, { content });
  }

  async getProjectCharacters(projectId: string): Promise<Character[]> {
    const result = await handleSupabaseCall(
      () => supabase
        .from('characters')
        .select('*')
        .eq('project_id', projectId)
        .order('name', { ascending: true })
    );

    if (!result.success) {
      console.error('Failed to get project characters:', result.error);
      return [];
    }

    return result.data || [];
  }

  async createCharacter(characterData: Omit<Character, 'id' | 'created_at' | 'updated_at'>): Promise<Character> {
    const characterId = crypto.randomUUID();
    
    const insertData = {
      ...characterData,
      id: characterId
    };

    // Step 1: INSERT only
    const insertResult = await handleSupabaseCall(
      () => supabase
        .from('characters')
        .insert(insertData),
      { disableCache: true }
    );

    if (!insertResult.success) {
      throw new Error(`Failed to create character: ${insertResult.error?.message}`);
    }

    // Step 2: SELECT the created character
    const selectResult = await handleSupabaseCall(
      () => supabase
        .from('characters')
        .select('*')
        .eq('id', characterId)
        .single(),
      { disableCache: true }
    );

    if (!selectResult.success || !selectResult.data) {
      throw new Error('Failed to retrieve created character');
    }

    return selectResult.data;
  }

  async updateCharacter(characterId: string, updates: Partial<Character>): Promise<Character> {
    const result = await handleSupabaseCall(
      () => supabase
        .from('characters')
        .update(updates)
        .eq('id', characterId)
        .select()
        .single()
    );

    if (!result.success) {
      throw new Error(`Failed to update character: ${result.error?.message}`);
    }

    return result.data;
  }

  async deleteCharacter(characterId: string): Promise<void> {
    const result = await handleSupabaseCall(
      () => supabase
        .from('characters')
        .delete()
        .eq('id', characterId)
    );

    if (!result.success) {
      throw new Error(`Failed to delete character: ${result.error?.message}`);
    }
  }

  async getProjectLocations(projectId: string): Promise<Location[]> {
    const result = await handleSupabaseCall(
      () => supabase
        .from('locations')
        .select('*')
        .eq('project_id', projectId)
        .order('name', { ascending: true })
    );

    if (!result.success) {
      console.error('Failed to get project locations:', result.error);
      return [];
    }

    return result.data || [];
  }

  async createLocation(locationData: Omit<Location, 'id' | 'created_at' | 'updated_at'>): Promise<Location> {
    const locationId = crypto.randomUUID();
    
    const insertData = {
      ...locationData,
      id: locationId
    };

    // Step 1: INSERT only
    const insertResult = await handleSupabaseCall(
      () => supabase
        .from('locations')
        .insert(insertData),
      { disableCache: true }
    );

    if (!insertResult.success) {
      throw new Error(`Failed to create location: ${insertResult.error?.message}`);
    }

    // Step 2: SELECT the created location
    const selectResult = await handleSupabaseCall(
      () => supabase
        .from('locations')
        .select('*')
        .eq('id', locationId)
        .single(),
      { disableCache: true }
    );

    if (!selectResult.success || !selectResult.data) {
      throw new Error('Failed to retrieve created location');
    }

    return selectResult.data;
  }

  async updateLocation(locationId: string, updates: Partial<Location>): Promise<Location> {
    const result = await handleSupabaseCall(
      () => supabase
        .from('locations')
        .update(updates)
        .eq('id', locationId)
        .select()
        .single()
    );

    if (!result.success) {
      throw new Error(`Failed to update location: ${result.error?.message}`);
    }

    return result.data;
  }

  async deleteLocation(locationId: string): Promise<void> {
    const result = await handleSupabaseCall(
      () => supabase
        .from('locations')
        .delete()
        .eq('id', locationId)
    );

    if (!result.success) {
      throw new Error(`Failed to delete location: ${result.error?.message}`);
    }
  }

  async getProfile(userId: string): Promise<Profile | null> {
    const result = await handleSupabaseCall(
      () => supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single()
    );

    if (!result.success) {
      console.error('Failed to get profile:', result.error);
      return null;
    }

    return result.data;
  }

  async updateProfile(userId: string, updates: Partial<Profile>): Promise<Profile | null> {
    const result = await handleSupabaseCall(
      () => supabase
        .from('profiles')
        .update(updates)
        .eq('id', userId)
        .select()
        .single()
    );

    if (!result.success) {
      console.error('Failed to update profile:', result.error);
      return null;
    }

    return result.data;
  }

  private countWords(text: string): number {
    if (!text) return 0;
    return text.trim().split(/\s+/).filter(word => word.length > 0).length;
  }

  getServiceInfo() {
    return {
      name: 'Supabase',
      isOnline: true,
      supportsRealtime: true,
      supportsAuth: true
    };
  }
}

export class LocalStorageDataAdapter implements DataServiceAdapter {
  private storage: LocalStorageManager;
  private currentUserId: string = 'local_user'; // Default user for local storage

  constructor() {
    this.storage = new LocalStorageManager();
  }

  setCurrentUser(userId: string) {
    this.currentUserId = userId;
  }

  async getUserProjects(userId: string): Promise<Project[]> {
    const projects = await this.storage.listProjects();
    
    // Convert ProjectSummary to Project format
    const fullProjects: Project[] = [];
    for (const summary of projects) {
      const project = await this.storage.loadProject(summary.id);
      if (project) {
        // Convert local storage format to database format
        fullProjects.push({
          id: project.id,
          user_id: userId,
          title: project.title,
          description: project.description,
          genre: project.genre as any,
          project_type: project.project_type as any,
          created_at: project.created_at,
          updated_at: project.updated_at,
          current_word_count: project.current_word_count,
          target_word_count: project.target_word_count,
          status: project.status as any,
          settings: project.settings as any,
          metadata: project.metadata
        });
      }
    }

    return fullProjects;
  }

  async getProject(projectId: string, userId?: string): Promise<Project | null> {
    const project = await this.storage.loadProject(projectId);
    if (!project) return null;

    // 사용자 ID가 제공되면 검증
    if (userId && this.currentUserId !== userId) {
      console.warn('🔒 [LOCAL_ADAPTER] User ID mismatch:', {
        requestedUserId: userId,
        currentUserId: this.currentUserId
      });
      return null;
    }

    return {
      id: project.id,
      user_id: this.currentUserId,
      title: project.title,
      description: project.description,
      genre: project.genre as any,
      project_type: project.project_type as any,
      created_at: project.created_at,
      updated_at: project.updated_at,
      current_word_count: project.current_word_count,
      target_word_count: project.target_word_count,
      status: project.status as any,
      settings: project.settings as any,
      metadata: project.metadata
    };
  }

  async createProject(userId: string, projectData: Omit<Project, 'id' | 'user_id' | 'created_at' | 'updated_at'>): Promise<Project> {
    const localProject = await this.storage.createProject({
      title: projectData.title,
      description: projectData.description,
      genre: projectData.genre,
      project_type: projectData.project_type,
      current_word_count: projectData.current_word_count || 0,
      target_word_count: projectData.target_word_count,
      status: projectData.status || 'draft',
      settings: projectData.settings || {
        language: 'ko',
        theme: 'dark',
        autoSave: true,
        autoSaveInterval: 2000,
        notifications: true
      },
      metadata: projectData.metadata || {}
    });

    return {
      id: localProject.id,
      user_id: userId,
      title: localProject.title,
      description: localProject.description,
      genre: localProject.genre as any,
      project_type: localProject.project_type as any,
      created_at: localProject.created_at,
      updated_at: localProject.updated_at,
      current_word_count: localProject.current_word_count,
      target_word_count: localProject.target_word_count,
      status: localProject.status as any,
      settings: localProject.settings as any,
      metadata: localProject.metadata
    };
  }

  async updateProject(projectId: string, updates: Partial<Project>): Promise<Project> {
    const updated = await this.storage.updateProject(projectId, {
      title: updates.title,
      description: updates.description,
      genre: updates.genre,
      project_type: updates.project_type,
      current_word_count: updates.current_word_count,
      target_word_count: updates.target_word_count,
      status: updates.status,
      settings: updates.settings,
      metadata: updates.metadata
    });

    return {
      id: updated.id,
      user_id: this.currentUserId,
      title: updated.title,
      description: updated.description,
      genre: updated.genre as any,
      project_type: updated.project_type as any,
      created_at: updated.created_at,
      updated_at: updated.updated_at,
      current_word_count: updated.current_word_count,
      target_word_count: updated.target_word_count,
      status: updated.status as any,
      settings: updated.settings as any,
      metadata: updated.metadata
    };
  }

  async deleteProject(projectId: string): Promise<void> {
    await this.storage.deleteProject(projectId);
  }

  async getProjectDocuments(projectId: string): Promise<Document[]> {
    const documents = await this.storage.getProjectDocuments(projectId);
    
    return documents.map(doc => ({
      id: doc.id,
      project_id: doc.project_id,
      title: doc.title,
      content: doc.content,
      document_type: doc.document_type as any,
      parent_id: doc.parent_id,
      order_index: doc.order_index,
      word_count: doc.word_count,
      created_at: doc.created_at,
      updated_at: doc.updated_at,
      metadata: doc.metadata
    }));
  }

  async getDocument(documentId: string): Promise<Document | null> {
    const doc = await this.storage.loadDocument(documentId);
    if (!doc) return null;

    return {
      id: doc.id,
      project_id: doc.project_id,
      title: doc.title,
      content: doc.content,
      document_type: doc.document_type as any,
      parent_id: doc.parent_id,
      order_index: doc.order_index,
      word_count: doc.word_count,
      created_at: doc.created_at,
      updated_at: doc.updated_at,
      metadata: doc.metadata
    };
  }

  async createDocument(documentData: Omit<Document, 'id' | 'created_at' | 'updated_at' | 'word_count'>): Promise<Document> {
    const doc = await this.storage.createDocument({
      project_id: documentData.project_id,
      title: documentData.title,
      content: documentData.content || '',
      document_type: documentData.document_type,
      parent_id: documentData.parent_id,
      order_index: documentData.order_index,
      metadata: documentData.metadata || {}
    });

    return {
      id: doc.id,
      project_id: doc.project_id,
      title: doc.title,
      content: doc.content,
      document_type: doc.document_type as any,
      parent_id: doc.parent_id,
      order_index: doc.order_index,
      word_count: doc.word_count,
      created_at: doc.created_at,
      updated_at: doc.updated_at,
      metadata: doc.metadata
    };
  }

  async updateDocument(documentId: string, updates: Partial<Document>): Promise<Document> {
    const updated = await this.storage.updateDocument(documentId, {
      title: updates.title,
      content: updates.content,
      document_type: updates.document_type,
      parent_id: updates.parent_id,
      order_index: updates.order_index,
      metadata: updates.metadata
    });

    return {
      id: updated.id,
      project_id: updated.project_id,
      title: updated.title,
      content: updated.content,
      document_type: updated.document_type as any,
      parent_id: updated.parent_id,
      order_index: updated.order_index,
      word_count: updated.word_count,
      created_at: updated.created_at,
      updated_at: updated.updated_at,
      metadata: updated.metadata
    };
  }

  async deleteDocument(documentId: string): Promise<void> {
    await this.storage.deleteDocument(documentId);
  }

  async autoSaveDocument(documentId: string, content: string): Promise<void> {
    await this.storage.autoSaveDocument(documentId, content);
  }

  async getProjectCharacters(projectId: string): Promise<Character[]> {
    const characters = await this.storage.getProjectCharacters(projectId);
    
    return characters.map(char => ({
      id: char.id,
      project_id: char.project_id,
      name: char.name,
      role: char.role as any,
      description: char.description,
      traits: char.traits,
      dialogue_style: char.dialogue_style,
      relationships: char.relationships,
      first_appearance: char.first_appearance,
      created_at: char.created_at,
      updated_at: char.updated_at
    }));
  }

  async createCharacter(characterData: Omit<Character, 'id' | 'created_at' | 'updated_at'>): Promise<Character> {
    const char = await this.storage.createCharacter({
      project_id: characterData.project_id,
      name: characterData.name,
      role: characterData.role,
      description: characterData.description,
      traits: characterData.traits || [],
      dialogue_style: characterData.dialogue_style,
      relationships: characterData.relationships || [],
      first_appearance: characterData.first_appearance
    });

    return {
      id: char.id,
      project_id: char.project_id,
      name: char.name,
      role: char.role as any,
      description: char.description,
      traits: char.traits,
      dialogue_style: char.dialogue_style,
      relationships: char.relationships,
      first_appearance: char.first_appearance,
      created_at: char.created_at,
      updated_at: char.updated_at
    };
  }

  async updateCharacter(characterId: string, updates: Partial<Character>): Promise<Character> {
    const updated = await this.storage.updateCharacter(characterId, {
      name: updates.name,
      role: updates.role,
      description: updates.description,
      traits: updates.traits,
      dialogue_style: updates.dialogue_style,
      relationships: updates.relationships,
      first_appearance: updates.first_appearance
    });

    return {
      id: updated.id,
      project_id: updated.project_id,
      name: updated.name,
      role: updated.role as any,
      description: updated.description,
      traits: updated.traits,
      dialogue_style: updated.dialogue_style,
      relationships: updated.relationships,
      first_appearance: updated.first_appearance,
      created_at: updated.created_at,
      updated_at: updated.updated_at
    };
  }

  async deleteCharacter(characterId: string): Promise<void> {
    await this.storage.deleteCharacter(characterId);
  }

  async getProjectLocations(projectId: string): Promise<Location[]> {
    const locations = await this.storage.getProjectLocations(projectId);
    
    return locations.map(loc => ({
      id: loc.id,
      project_id: loc.project_id,
      name: loc.name,
      description: loc.description,
      location_type: loc.location_type,
      importance: loc.importance as any,
      first_appearance: loc.first_appearance,
      created_at: loc.created_at,
      updated_at: loc.updated_at
    }));
  }

  async createLocation(locationData: Omit<Location, 'id' | 'created_at' | 'updated_at'>): Promise<Location> {
    const loc = await this.storage.createLocation({
      project_id: locationData.project_id,
      name: locationData.name,
      description: locationData.description,
      location_type: locationData.location_type,
      importance: locationData.importance,
      first_appearance: locationData.first_appearance
    });

    return {
      id: loc.id,
      project_id: loc.project_id,
      name: loc.name,
      description: loc.description,
      location_type: loc.location_type,
      importance: loc.importance as any,
      first_appearance: loc.first_appearance,
      created_at: loc.created_at,
      updated_at: loc.updated_at
    };
  }

  async updateLocation(locationId: string, updates: Partial<Location>): Promise<Location> {
    const updated = await this.storage.updateLocation(locationId, {
      name: updates.name,
      description: updates.description,
      location_type: updates.location_type,
      importance: updates.importance,
      first_appearance: updates.first_appearance
    });

    return {
      id: updated.id,
      project_id: updated.project_id,
      name: updated.name,
      description: updated.description,
      location_type: updated.location_type,
      importance: updated.importance as any,
      first_appearance: updated.first_appearance,
      created_at: updated.created_at,
      updated_at: updated.updated_at
    };
  }

  async deleteLocation(locationId: string): Promise<void> {
    await this.storage.deleteLocation(locationId);
  }

  getServiceInfo() {
    return {
      name: 'Local Storage',
      isOnline: false,
      supportsRealtime: false,
      supportsAuth: false
    };
  }
}

// Service manager that switches between adapters
export class DataServiceManager {
  private currentAdapter: DataServiceAdapter;
  private supabaseAdapter: SupabaseDataAdapter;
  private localStorageAdapter: LocalStorageDataAdapter;
  private initializationPromise: Promise<void>;

  constructor() {
    this.supabaseAdapter = new SupabaseDataAdapter();
    this.localStorageAdapter = new LocalStorageDataAdapter();
    
    // Start with local storage by default, will switch to Supabase if available
    this.currentAdapter = this.localStorageAdapter;
    
    // Store initialization promise to allow waiting for completion
    this.initializationPromise = this.initializeAdapter();
  }

  // Public method to wait for service initialization
  async waitForInitialization(): Promise<void> {
    await this.initializationPromise;
  }

  private async initializeAdapter(): Promise<void> {
    const maxRetries = 2; // Fewer retries during initialization to avoid blocking
    let lastError: any;

    console.log('🔧 Starting DataServiceManager initialization...');

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        console.log(`⏳ Initialization attempt ${attempt}/${maxRetries}...`);
        // Try to use Supabase first with retry mechanism
        const healthCheck = await this.checkSupabaseHealth();
        console.log(`🏥 Health check result (attempt ${attempt}):`, healthCheck);
        
        if (healthCheck.isHealthy) {
          this.currentAdapter = this.supabaseAdapter;
          console.log('✅ Successfully initialized with Supabase adapter');
          return; // Successfully initialized, exit early
        }
        
        // If health check failed, wait before retry (except on last attempt)
        if (attempt < maxRetries) {
          const delay = 1000 * attempt; // Linear backoff for initialization (1s, 2s)
          if (process.env.NODE_ENV === 'development') {
            console.log(`Supabase initialization failed (attempt ${attempt}/${maxRetries}), retrying in ${delay}ms`);
          }
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      } catch (error) {
        lastError = error;
        if (attempt < maxRetries) {
          const delay = 1000 * attempt;
          if (process.env.NODE_ENV === 'development') {
            console.log(`Supabase initialization error (attempt ${attempt}/${maxRetries}), retrying in ${delay}ms:`, error);
          }
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      }
    }
    
    // Fallback to local storage after all retries failed
    console.log('⚠️  Failed to initialize Supabase after all attempts, falling back to LocalStorage');
    console.log('❌ Last error:', lastError);
    console.log('🗄️  Using LocalStorage adapter as fallback');
  }

  private async checkSupabaseHealth(): Promise<{ isHealthy: boolean }> {
    try {
      console.log('🏥 Running Supabase health check...');
      // Enhanced health check with retry mechanism and cache disabled
      const result = await handleSupabaseCall(
        () => supabase.from('profiles').select('id').limit(1),
        { retryAttempts: 3, timeout: 8000, disableCache: true }  // 캐시 비활성화로 실시간 상태 확인
      );
      
      console.log('🏥 Health check result:', { success: result.success, error: result.error });
      return { isHealthy: result.success };
    } catch (error) {
      console.error('🏥 Health check exception:', error);
      return { isHealthy: false };
    }
  }

  // Switch to Supabase adapter with retry mechanism
  async switchToSupabase(): Promise<boolean> {
    const maxRetries = 3;
    let lastError: any;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        const healthCheck = await this.checkSupabaseHealth();
        if (healthCheck.isHealthy) {
          this.currentAdapter = this.supabaseAdapter;
          console.log('Switched to Supabase data adapter');
          return true;
        }
        
        // If health check failed but no exception, wait before retry
        if (attempt < maxRetries) {
          const delay = Math.min(1000 * Math.pow(2, attempt - 1), 5000); // Exponential backoff, max 5s
          console.log(`Supabase health check failed (attempt ${attempt}/${maxRetries}), retrying in ${delay}ms`);
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      } catch (error) {
        lastError = error;
        console.error(`Failed to switch to Supabase (attempt ${attempt}/${maxRetries}):`, error);
        
        // Wait before retry (except on last attempt)
        if (attempt < maxRetries) {
          const delay = Math.min(1000 * Math.pow(2, attempt - 1), 5000);
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      }
    }
    
    console.error('Failed to switch to Supabase after all retry attempts:', lastError);
    return false;
  }

  // Switch to local storage adapter
  switchToLocalStorage(): void {
    this.currentAdapter = this.localStorageAdapter;
    console.log('Switched to local storage data adapter');
  }

  // Get current adapter info
  getCurrentAdapterInfo() {
    return this.currentAdapter.getServiceInfo();
  }

  // Delegate all methods to current adapter
  async getUserProjects(userId: string): Promise<Project[]> {
    await this.waitForInitialization();
    return this.currentAdapter.getUserProjects(userId);
  }

  async getProject(projectId: string, userId?: string): Promise<Project | null> {
    await this.waitForInitialization();
    return this.currentAdapter.getProject(projectId, userId);
  }

  async createProject(userId: string, projectData: Omit<Project, 'id' | 'user_id' | 'created_at' | 'updated_at'>): Promise<Project> {
    return this.currentAdapter.createProject(userId, projectData);
  }

  async updateProject(projectId: string, updates: Partial<Project>): Promise<Project> {
    return this.currentAdapter.updateProject(projectId, updates);
  }

  async deleteProject(projectId: string): Promise<void> {
    return this.currentAdapter.deleteProject(projectId);
  }

  async getProjectDocuments(projectId: string): Promise<Document[]> {
    await this.waitForInitialization();
    return this.currentAdapter.getProjectDocuments(projectId);
  }

  async getDocument(documentId: string): Promise<Document | null> {
    await this.waitForInitialization();
    return this.currentAdapter.getDocument(documentId);
  }

  async createDocument(documentData: Omit<Document, 'id' | 'created_at' | 'updated_at' | 'word_count'>): Promise<Document> {
    return this.currentAdapter.createDocument(documentData);
  }

  async updateDocument(documentId: string, updates: Partial<Document>): Promise<Document> {
    return this.currentAdapter.updateDocument(documentId, updates);
  }

  async deleteDocument(documentId: string): Promise<void> {
    return this.currentAdapter.deleteDocument(documentId);
  }

  async autoSaveDocument(documentId: string, content: string): Promise<void> {
    return this.currentAdapter.autoSaveDocument(documentId, content);
  }

  async getProjectCharacters(projectId: string): Promise<Character[]> {
    await this.waitForInitialization();
    return this.currentAdapter.getProjectCharacters(projectId);
  }

  async createCharacter(characterData: Omit<Character, 'id' | 'created_at' | 'updated_at'>): Promise<Character> {
    return this.currentAdapter.createCharacter(characterData);
  }

  async updateCharacter(characterId: string, updates: Partial<Character>): Promise<Character> {
    return this.currentAdapter.updateCharacter(characterId, updates);
  }

  async deleteCharacter(characterId: string): Promise<void> {
    return this.currentAdapter.deleteCharacter(characterId);
  }

  async getProjectLocations(projectId: string): Promise<Location[]> {
    await this.waitForInitialization();
    return this.currentAdapter.getProjectLocations(projectId);
  }

  async createLocation(locationData: Omit<Location, 'id' | 'created_at' | 'updated_at'>): Promise<Location> {
    return this.currentAdapter.createLocation(locationData);
  }

  async updateLocation(locationId: string, updates: Partial<Location>): Promise<Location> {
    return this.currentAdapter.updateLocation(locationId, updates);
  }

  async deleteLocation(locationId: string): Promise<void> {
    return this.currentAdapter.deleteLocation(locationId);
  }

  async getProfile(userId: string): Promise<Profile | null> {
    await this.waitForInitialization();
    if (this.currentAdapter.getProfile) {
      return this.currentAdapter.getProfile(userId);
    }
    return null;
  }

  async updateProfile(userId: string, updates: Partial<Profile>): Promise<Profile | null> {
    if (this.currentAdapter.updateProfile) {
      return this.currentAdapter.updateProfile(userId, updates);
    }
    return null;
  }
}

// Global instance - lazy initialization to avoid SSR issues
let dataServiceInstance: DataServiceManager | null = null;

export const dataService = {
  getInstance(): DataServiceManager {
    if (!dataServiceInstance) {
      dataServiceInstance = new DataServiceManager();
    }
    return dataServiceInstance;
  },

  // Delegate all methods to the instance
  async getUserProjects(userId: string): Promise<Project[]> {
    return this.getInstance().getUserProjects(userId);
  },

  async getProject(projectId: string, userId?: string): Promise<Project | null> {
    return this.getInstance().getProject(projectId, userId);
  },

  async createProject(userId: string, projectData: Omit<Project, 'id' | 'user_id' | 'created_at' | 'updated_at'>): Promise<Project> {
    return this.getInstance().createProject(userId, projectData);
  },

  async updateProject(projectId: string, updates: Partial<Project>): Promise<Project> {
    return this.getInstance().updateProject(projectId, updates);
  },

  async deleteProject(projectId: string): Promise<void> {
    return this.getInstance().deleteProject(projectId);
  },

  async getProjectDocuments(projectId: string): Promise<Document[]> {
    return this.getInstance().getProjectDocuments(projectId);
  },

  async getDocument(documentId: string): Promise<Document | null> {
    return this.getInstance().getDocument(documentId);
  },

  async createDocument(documentData: Omit<Document, 'id' | 'created_at' | 'updated_at' | 'word_count'>): Promise<Document> {
    return this.getInstance().createDocument(documentData);
  },

  async updateDocument(documentId: string, updates: Partial<Document>): Promise<Document> {
    return this.getInstance().updateDocument(documentId, updates);
  },

  async deleteDocument(documentId: string): Promise<void> {
    return this.getInstance().deleteDocument(documentId);
  },

  async autoSaveDocument(documentId: string, content: string): Promise<void> {
    return this.getInstance().autoSaveDocument(documentId, content);
  },

  async getProjectCharacters(projectId: string): Promise<Character[]> {
    return this.getInstance().getProjectCharacters(projectId);
  },

  async createCharacter(characterData: Omit<Character, 'id' | 'created_at' | 'updated_at'>): Promise<Character> {
    return this.getInstance().createCharacter(characterData);
  },

  async updateCharacter(characterId: string, updates: Partial<Character>): Promise<Character> {
    return this.getInstance().updateCharacter(characterId, updates);
  },

  async deleteCharacter(characterId: string): Promise<void> {
    return this.getInstance().deleteCharacter(characterId);
  },

  async getProjectLocations(projectId: string): Promise<Location[]> {
    return this.getInstance().getProjectLocations(projectId);
  },

  async createLocation(locationData: Omit<Location, 'id' | 'created_at' | 'updated_at'>): Promise<Location> {
    return this.getInstance().createLocation(locationData);
  },

  async updateLocation(locationId: string, updates: Partial<Location>): Promise<Location> {
    return this.getInstance().updateLocation(locationId, updates);
  },

  async deleteLocation(locationId: string): Promise<void> {
    return this.getInstance().deleteLocation(locationId);
  },

  async getProfile(userId: string): Promise<Profile | null> {
    return this.getInstance().getProfile(userId);
  },

  async updateProfile(userId: string, updates: Partial<Profile>): Promise<Profile | null> {
    return this.getInstance().updateProfile(userId, updates);
  },

  getCurrentAdapterInfo() {
    return this.getInstance().getCurrentAdapterInfo();
  },

  async switchToSupabase(): Promise<boolean> {
    return this.getInstance().switchToSupabase();
  },

  switchToLocalStorage(): void {
    this.getInstance().switchToLocalStorage();
  },

  async waitForInitialization(): Promise<void> {
    return this.getInstance().waitForInitialization();
  }
};