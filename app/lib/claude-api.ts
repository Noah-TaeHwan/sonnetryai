// Claude API integration for Smart Import analysis
export interface ClaudeAnalysisRequest {
  textChunks: string[];
  analysisType: 'structure' | 'characters' | 'worldbuilding' | 'style';
  metadata?: {
    fileName: string;
    wordCount: number;
    estimatedPages: number;
  };
}

export interface StructureAnalysisResult {
  chapters: ExtractedChapter[];
  overallStructure: {
    acts: number;
    totalChapters: number;
    averageChapterLength: number;
  };
  confidence: number;
}

export interface CharacterAnalysisResult {
  characters: ExtractedCharacter[];
  relationships: CharacterRelationship[];
  confidence: number;
}

export interface WorldbuildingAnalysisResult {
  locations: ExtractedLocation[];
  timeline: TimelineEvent[];
  worldElements: WorldElement[];
  confidence: number;
}

export interface StyleAnalysisResult {
  genre: string;
  pointOfView: string;
  tense: string;
  tone: string;
  writingStyle: {
    averageSentenceLength: number;
    vocabularyLevel: 'simple' | 'moderate' | 'complex';
    dialogueRatio: number;
  };
  confidence: number;
}

export interface ExtractedChapter {
  title: string;
  startPosition: number;
  endPosition: number;
  wordCount: number;
  summary: string;
  sceneType: 'action' | 'dialogue' | 'description' | 'internal';
  keyCharacters: string[];
}

export interface ExtractedCharacter {
  name: string;
  aliases: string[];
  role: 'protagonist' | 'antagonist' | 'supporting' | 'minor';
  description: string;
  traits: string[];
  firstAppearance: number;
  relationships: string[];
  dialogueStyle: string;
}

export interface CharacterRelationship {
  characterA: string;
  characterB: string;
  relationshipType: string;
  description: string;
  strength: number; // 1-10
}

export interface ExtractedLocation {
  name: string;
  description: string;
  locationType: string;
  firstAppearance: number;
  importance: 'major' | 'minor';
}

export interface TimelineEvent {
  event: string;
  timeReference: string;
  chapterReference: number;
  importance: number;
}

export interface WorldElement {
  type: 'magic_system' | 'technology' | 'culture' | 'politics' | 'religion';
  name: string;
  description: string;
}

export class ClaudeAnalysisService {
  private static readonly API_BASE_URL = 'https://api.anthropic.com/v1';
  private static readonly MODEL = 'claude-3-5-sonnet-20241022';
  private static readonly MAX_TOKENS = 4000;

  /**
   * Analyzes document structure using Claude API
   */
  static async analyzeStructure(request: ClaudeAnalysisRequest): Promise<StructureAnalysisResult> {
    const prompt = this.buildStructurePrompt(request.textChunks, request.metadata);
    
    try {
      const response = await this.callClaudeAPI(prompt);
      return this.parseStructureResponse(response);
    } catch (error) {
      console.error('Structure analysis error:', error);
      
      // Use fallback mock analysis
      return this.generateMockStructureAnalysis(request);
    }
  }

  /**
   * Analyzes characters using Claude API
   */
  static async analyzeCharacters(request: ClaudeAnalysisRequest): Promise<CharacterAnalysisResult> {
    const prompt = this.buildCharacterPrompt(request.textChunks, request.metadata);
    
    try {
      const response = await this.callClaudeAPI(prompt);
      return this.parseCharacterResponse(response);
    } catch (error) {
      console.error('Character analysis error:', error);
      
      // Use fallback mock analysis
      return this.generateMockCharacterAnalysis(request);
    }
  }

  /**
   * Analyzes worldbuilding elements using Claude API
   */
  static async analyzeWorldbuilding(request: ClaudeAnalysisRequest): Promise<WorldbuildingAnalysisResult> {
    const prompt = this.buildWorldbuildingPrompt(request.textChunks, request.metadata);
    
    try {
      const response = await this.callClaudeAPI(prompt);
      return this.parseWorldbuildingResponse(response);
    } catch (error) {
      console.error('Worldbuilding analysis error:', error);
      
      // Use fallback mock analysis
      return this.generateMockWorldbuildingAnalysis(request);
    }
  }

  /**
   * Analyzes writing style using Claude API
   */
  static async analyzeStyle(request: ClaudeAnalysisRequest): Promise<StyleAnalysisResult> {
    const prompt = this.buildStylePrompt(request.textChunks, request.metadata);
    
    try {
      const response = await this.callClaudeAPI(prompt);
      return this.parseStyleResponse(response);
    } catch (error) {
      console.error('Style analysis error:', error);
      
      // Use fallback mock analysis
      return this.generateMockStyleAnalysis(request);
    }
  }

  /**
   * Calls Claude API with the given prompt
   */
  private static async callClaudeAPI(prompt: string): Promise<string> {
    const apiKey = import.meta.env.VITE_ANTHROPIC_API_KEY;
    
    if (!apiKey || apiKey === 'your_anthropic_api_key') {
      throw new Error('Anthropic API key not configured');
    }

    try {
      const response = await fetch(`${this.API_BASE_URL}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: this.MODEL,
          max_tokens: this.MAX_TOKENS,
          messages: [
            {
              role: 'user',
              content: prompt,
            },
          ],
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(`Claude API error: ${response.status} - ${errorData.error?.message || response.statusText}`);
      }

      const data = await response.json();
      return data.content[0].text;
    } catch (error) {
      console.error('Claude API call failed:', error);
      
      // Check if this is a configuration error
      if ((error as Error).message.includes('not configured')) {
        throw new Error('Anthropic API key not configured - using mock analysis');
      }
      
      // Re-throw other errors to be handled by the calling code
      throw error;
    }
  }

  /**
   * Builds prompt for structure analysis
   */
  private static buildStructurePrompt(chunks: string[], metadata?: any): string {
    return `
다음 소설 원고의 구조를 분석해주세요. 한국 웹소설의 특성을 고려하여 분석해주세요.

원고 정보:
- 파일명: ${metadata?.fileName || '알 수 없음'}
- 단어 수: ${metadata?.wordCount || '알 수 없음'}
- 예상 페이지: ${metadata?.estimatedPages || '알 수 없음'}

분석할 텍스트:
${chunks.join('\n\n---\n\n')}

다음 형식으로 JSON 응답해주세요:
{
  "chapters": [
    {
      "title": "챕터 제목",
      "startPosition": 0,
      "endPosition": 1000,
      "wordCount": 500,
      "summary": "챕터 요약",
      "sceneType": "action|dialogue|description|internal",
      "keyCharacters": ["캐릭터1", "캐릭터2"]
    }
  ],
  "overallStructure": {
    "acts": 3,
    "totalChapters": 26,
    "averageChapterLength": 2000
  },
  "confidence": 0.85
}

분석 기준:
1. 챕터/화 구분 (번호, 제목, 구분선 패턴 인식)
2. 씬 전환점 (시간, 장소, 시점 변화)
3. 서술 유형 (대화, 액션, 묘사, 내적 독백)
4. 95% 정확도 목표
`;
  }

  /**
   * Builds prompt for character analysis
   */
  private static buildCharacterPrompt(chunks: string[], metadata?: any): string {
    return `
다음 소설 원고에서 캐릭터들을 추출하고 분석해주세요.

원고 정보:
- 파일명: ${metadata?.fileName || '알 수 없음'}
- 단어 수: ${metadata?.wordCount || '알 수 없음'}

분석할 텍스트:
${chunks.join('\n\n---\n\n')}

다음 형식으로 JSON 응답해주세요:
{
  "characters": [
    {
      "name": "캐릭터 이름",
      "aliases": ["별명1", "별명2"],
      "role": "protagonist|antagonist|supporting|minor",
      "description": "캐릭터 설명",
      "traits": ["특징1", "특징2"],
      "firstAppearance": 100,
      "relationships": ["관련 캐릭터들"],
      "dialogueStyle": "말투 특징"
    }
  ],
  "relationships": [
    {
      "characterA": "캐릭터A",
      "characterB": "캐릭터B", 
      "relationshipType": "관계 유형",
      "description": "관계 설명",
      "strength": 8
    }
  ],
  "confidence": 0.90
}

분석 기준:
1. 주요 캐릭터 추출 (90% 정확도 목표)
2. 캐릭터 역할 분류
3. 캐릭터 간 관계 파악
4. 말투와 성격 특성 분석
`;
  }

  /**
   * Builds prompt for worldbuilding analysis
   */
  private static buildWorldbuildingPrompt(chunks: string[], metadata?: any): string {
    return `
다음 소설 원고의 세계관과 배경 설정을 분석해주세요.

원고 정보:
- 파일명: ${metadata?.fileName || '알 수 없음'}

분석할 텍스트:
${chunks.join('\n\n---\n\n')}

다음 형식으로 JSON 응답해주세요:
{
  "locations": [
    {
      "name": "장소명",
      "description": "장소 설명",
      "locationType": "장소 유형",
      "firstAppearance": 200,
      "importance": "major|minor"
    }
  ],
  "timeline": [
    {
      "event": "사건 내용",
      "timeReference": "시간 참조",
      "chapterReference": 1,
      "importance": 8
    }
  ],
  "worldElements": [
    {
      "type": "magic_system|technology|culture|politics|religion",
      "name": "요소명",
      "description": "요소 설명"
    }
  ],
  "confidence": 0.80
}

분석 기준:
1. 장소/배경 설정 (80% 정확도 목표)
2. 타임라인 요소 추출
3. 세계관 특수 요소 파악
`;
  }

  /**
   * Builds prompt for style analysis
   */
  private static buildStylePrompt(chunks: string[], metadata?: any): string {
    return `
다음 소설 원고의 문체와 스타일을 분석해주세요.

분석할 텍스트:
${chunks.join('\n\n---\n\n')}

다음 형식으로 JSON 응답해주세요:
{
  "genre": "장르",
  "pointOfView": "시점",
  "tense": "시제",
  "tone": "어조",
  "writingStyle": {
    "averageSentenceLength": 15,
    "vocabularyLevel": "simple|moderate|complex",
    "dialogueRatio": 0.3
  },
  "confidence": 0.85
}

분석 기준:
1. 장르 분류 (판타지, 로맨스, 미스터리 등)
2. 서술 시점 (1인칭, 3인칭 등)
3. 문체 특성 분석
4. 어조와 분위기 파악
`;
  }

  /**
   * Parses structure analysis response
   */
  private static parseStructureResponse(response: string): StructureAnalysisResult {
    try {
      const parsed = JSON.parse(response);
      return {
        chapters: parsed.chapters || [],
        overallStructure: parsed.overallStructure || {
          acts: 3,
          totalChapters: 0,
          averageChapterLength: 0
        },
        confidence: parsed.confidence || 0.5
      };
    } catch (error) {
      console.error('Failed to parse structure response:', error);
      throw new Error('Invalid structure analysis response');
    }
  }

  /**
   * Parses character analysis response
   */
  private static parseCharacterResponse(response: string): CharacterAnalysisResult {
    try {
      const parsed = JSON.parse(response);
      return {
        characters: parsed.characters || [],
        relationships: parsed.relationships || [],
        confidence: parsed.confidence || 0.5
      };
    } catch (error) {
      console.error('Failed to parse character response:', error);
      throw new Error('Invalid character analysis response');
    }
  }

  /**
   * Parses worldbuilding analysis response
   */
  private static parseWorldbuildingResponse(response: string): WorldbuildingAnalysisResult {
    try {
      const parsed = JSON.parse(response);
      return {
        locations: parsed.locations || [],
        timeline: parsed.timeline || [],
        worldElements: parsed.worldElements || [],
        confidence: parsed.confidence || 0.5
      };
    } catch (error) {
      console.error('Failed to parse worldbuilding response:', error);
      throw new Error('Invalid worldbuilding analysis response');
    }
  }

  /**
   * Parses style analysis response
   */
  private static parseStyleResponse(response: string): StyleAnalysisResult {
    try {
      const parsed = JSON.parse(response);
      return {
        genre: parsed.genre || 'Unknown',
        pointOfView: parsed.pointOfView || 'Unknown',
        tense: parsed.tense || 'Unknown',
        tone: parsed.tone || 'Unknown',
        writingStyle: parsed.writingStyle || {
          averageSentenceLength: 0,
          vocabularyLevel: 'moderate',
          dialogueRatio: 0
        },
        confidence: parsed.confidence || 0.5
      };
    } catch (error) {
      console.error('Failed to parse style response:', error);
      throw new Error('Invalid style analysis response');
    }
  }

  /**
   * Estimates API cost for analysis
   */
  static estimateCost(textLength: number): number {
    // Rough estimation: Claude 3.5 Sonnet costs ~$3 per million input tokens
    // Average ~4 characters per token
    const estimatedTokens = textLength / 4;
    const costPerToken = 3 / 1000000; // $3 per million tokens
    return estimatedTokens * costPerToken;
  }

  /**
   * Tracks API usage for cost monitoring
   */
  static async trackUsage(userId: string, tokensUsed: number, cost: number, serviceType: string) {
    try {
      // This would typically be called from a server-side function
      // For now, we'll just log it
      console.log('API Usage:', {
        userId,
        tokensUsed,
        cost,
        serviceType,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      console.error('Failed to track API usage:', error);
    }
  }

  /**
   * Generate mock structure analysis when API is unavailable
   */
  private static generateMockStructureAnalysis(request: ClaudeAnalysisRequest): StructureAnalysisResult {
    const textLength = request.textChunks.join('').length;
    const estimatedChapters = Math.max(1, Math.floor(textLength / 2000));
    
    const chapters: ExtractedChapter[] = [];
    let currentPosition = 0;
    
    for (let i = 0; i < estimatedChapters; i++) {
      const chapterLength = Math.floor(textLength / estimatedChapters);
      chapters.push({
        title: `챕터 ${i + 1}`,
        startPosition: currentPosition,
        endPosition: currentPosition + chapterLength,
        wordCount: Math.floor(chapterLength / 5), // Rough word estimate
        summary: '목업 모드에서 생성된 챕터 요약입니다.',
        sceneType: ['action', 'dialogue', 'description', 'internal'][i % 4] as any,
        keyCharacters: ['주인공', '조연']
      });
      currentPosition += chapterLength;
    }

    return {
      chapters,
      overallStructure: {
        acts: Math.min(3, Math.max(1, Math.floor(estimatedChapters / 3))),
        totalChapters: estimatedChapters,
        averageChapterLength: Math.floor(textLength / estimatedChapters)
      },
      confidence: 0.6 // Lower confidence for mock data
    };
  }

  /**
   * Generate mock character analysis when API is unavailable
   */
  private static generateMockCharacterAnalysis(request: ClaudeAnalysisRequest): CharacterAnalysisResult {
    const mockCharacters: ExtractedCharacter[] = [
      {
        name: '주인공',
        aliases: ['주인공', '그', '그녀'],
        role: 'protagonist',
        description: '목업 모드에서 생성된 주인공 캐릭터입니다.',
        traits: ['용감함', '결단력', '책임감'],
        firstAppearance: 0,
        relationships: ['조연과의 우정'],
        dialogueStyle: '직설적이고 명확한 말투'
      },
      {
        name: '조연',
        aliases: ['친구', '동료'],
        role: 'supporting',
        description: '목업 모드에서 생성된 조연 캐릭터입니다.',
        traits: ['충성심', '유머감각', '지혜'],
        firstAppearance: 100,
        relationships: ['주인공과의 우정'],
        dialogueStyle: '친근하고 유머러스한 말투'
      }
    ];

    const mockRelationships: CharacterRelationship[] = [
      {
        characterA: '주인공',
        characterB: '조연',
        relationshipType: '친구',
        description: '서로를 신뢰하는 친구 관계',
        strength: 8
      }
    ];

    return {
      characters: mockCharacters,
      relationships: mockRelationships,
      confidence: 0.6
    };
  }

  /**
   * Generate mock worldbuilding analysis when API is unavailable
   */
  private static generateMockWorldbuildingAnalysis(request: ClaudeAnalysisRequest): WorldbuildingAnalysisResult {
    const mockLocations: ExtractedLocation[] = [
      {
        name: '주요 장소',
        description: '목업 모드에서 생성된 주요 배경 장소입니다.',
        locationType: '도시',
        firstAppearance: 0,
        importance: 'major'
      },
      {
        name: '보조 장소',
        description: '목업 모드에서 생성된 보조 배경 장소입니다.',
        locationType: '건물',
        firstAppearance: 200,
        importance: 'minor'
      }
    ];

    const mockTimeline: TimelineEvent[] = [
      {
        event: '이야기 시작',
        timeReference: '현재',
        chapterReference: 1,
        importance: 10
      },
      {
        event: '주요 사건',
        timeReference: '며칠 후',
        chapterReference: 2,
        importance: 8
      }
    ];

    const mockWorldElements: WorldElement[] = [
      {
        type: 'culture',
        name: '사회 구조',
        description: '목업 모드에서 생성된 세계관 요소입니다.'
      }
    ];

    return {
      locations: mockLocations,
      timeline: mockTimeline,
      worldElements: mockWorldElements,
      confidence: 0.6
    };
  }

  /**
   * Generate mock style analysis when API is unavailable
   */
  private static generateMockStyleAnalysis(request: ClaudeAnalysisRequest): StyleAnalysisResult {
    const textSample = request.textChunks.join(' ').slice(0, 1000);
    const sentences = textSample.split(/[.!?]/).filter(s => s.trim().length > 0);
    const averageSentenceLength = sentences.length > 0 
      ? Math.floor(textSample.length / sentences.length) 
      : 15;

    // Simple dialogue detection
    const dialogueMatches = textSample.match(/["']/g) || [];
    const dialogueRatio = dialogueMatches.length / textSample.length;

    return {
      genre: '일반 소설',
      pointOfView: '3인칭',
      tense: '과거형',
      tone: '중립적',
      writingStyle: {
        averageSentenceLength,
        vocabularyLevel: 'moderate',
        dialogueRatio: Math.min(1, dialogueRatio * 100)
      },
      confidence: 0.6
    };
  }
}