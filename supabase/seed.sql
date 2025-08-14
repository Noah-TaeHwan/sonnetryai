-- Insert sample data for development and testing

-- Sample user profile (this would normally be created by the auth trigger)
INSERT INTO public.profiles (id, email, full_name, subscription_status, preferences, writing_stats) VALUES
(
  '00000000-0000-0000-0000-000000000001',
  'demo@sonnetryai.com',
  'Demo User',
  'pro',
  '{"language": "ko", "theme": "light", "focusMode": false}',
  '{"totalWords": 15000, "sessionsCount": 25, "averageWPM": 45}'
);

-- Sample projects
INSERT INTO public.projects (id, user_id, title, description, project_type, genre, target_word_count, current_word_count, status, metadata, worldbuilding) VALUES
(
  '10000000-0000-0000-0000-000000000001',
  '00000000-0000-0000-0000-000000000001',
  '달빛 아래의 비밀',
  '현대 판타지 로맨스 소설. 평범한 대학생이 신비로운 능력을 가진 남자를 만나면서 벌어지는 이야기.',
  'novel',
  'fantasy',
  80000,
  12500,
  'active',
  '{"tags": ["현대판타지", "로맨스", "초능력"], "inspiration": "도시 속 숨겨진 마법 세계"}',
  '{"setting": "현대 서울", "magicSystem": "달의 힘을 빌린 능력자들", "organizations": ["달빛 수호자", "그림자 조직"]}'
),
(
  '10000000-0000-0000-0000-000000000002',
  '00000000-0000-0000-0000-000000000001',
  '시간을 거슬러',
  '시간여행을 소재로 한 SF 스릴러. 과거를 바꾸려는 주인공의 모험.',
  'novel',
  'sci_fi',
  60000,
  8200,
  'active',
  '{"tags": ["시간여행", "스릴러", "SF"], "inspiration": "나비효과와 운명"}',
  '{"timePeriods": ["2024년", "1995년", "2045년"], "rules": "과거 변경 시 현재도 변화", "technology": "시간 이동 장치"}'
);

-- Sample documents (hierarchical structure)
INSERT INTO public.documents (id, project_id, parent_id, title, content, document_type, order_index, word_count) VALUES
-- 달빛 아래의 비밀 - 1부
(
  '20000000-0000-0000-0000-000000000001',
  '10000000-0000-0000-0000-000000000001',
  NULL,
  '1부: 만남',
  '',
  'part',
  1,
  0
),
-- 1부 - 1장
(
  '20000000-0000-0000-0000-000000000002',
  '10000000-0000-0000-0000-000000000001',
  '20000000-0000-0000-0000-000000000001',
  '1장: 평범한 일상',
  '지은이는 오늘도 평범한 하루를 시작했다. 대학교 2학년, 문학과에 다니는 그녀에게는 특별할 것 없는 일상이었다. 하지만 그날 밤, 도서관에서 늦게까지 과제를 하던 중 이상한 일이 일어났다.

창밖으로 보이는 달이 유난히 밝았다. 그 순간, 도서관의 불이 모두 꺼지고 오직 달빛만이 실내를 비추고 있었다. 지은이는 무언가 이상함을 느꼈지만, 곧 전기가 복구되면서 모든 것이 원래대로 돌아왔다.

"이상하네..." 지은이는 중얼거리며 책을 정리했다. 하지만 그때, 누군가가 그녀를 지켜보고 있다는 느낌을 받았다.',
  'chapter',
  1,
  850
),
-- 1부 - 2장
(
  '20000000-0000-0000-0000-000000000003',
  '10000000-0000-0000-0000-000000000001',
  '20000000-0000-0000-0000-000000000001',
  '2장: 신비로운 만남',
  '다음 날, 지은이는 같은 시간에 다시 도서관을 찾았다. 어제의 일이 꿈이었는지 확인하고 싶었기 때문이다. 하지만 이번에는 더 놀라운 일이 기다리고 있었다.

도서관 구석진 곳에서 한 남자가 책을 읽고 있었다. 그의 주변만 유독 달빛이 밝게 비추고 있었고, 다른 사람들은 그를 전혀 알아차리지 못하는 것 같았다.

"당신만 나를 볼 수 있군요." 남자가 고개를 들며 말했다. 그의 눈동자는 달빛처럼 은빛으로 빛나고 있었다.',
  'chapter',
  2,
  650
),

-- 시간을 거슬러 - 1부
(
  '20000000-0000-0000-0000-000000000004',
  '10000000-0000-0000-0000-000000000002',
  NULL,
  '1부: 발견',
  '',
  'part',
  1,
  0
),
-- 1부 - 1장
(
  '20000000-0000-0000-0000-000000000005',
  '10000000-0000-0000-0000-000000000002',
  '20000000-0000-0000-0000-000000000004',
  '1장: 할아버지의 유품',
  '민수는 할아버지의 유품을 정리하던 중 이상한 장치를 발견했다. 손목시계 같기도 하고 나침반 같기도 한 그 물건은 복잡한 다이얼과 버튼들로 가득했다.

"이게 뭐지?" 민수는 호기심에 이끌려 장치를 만져보았다. 그 순간, 장치에서 푸른 빛이 나오며 이상한 소리가 들렸다.

갑자기 주변이 흐려지기 시작했고, 민수는 어지러움을 느꼈다. 그리고 다음 순간, 그는 전혀 다른 곳에 서 있었다.',
  'chapter',
  1,
  720
);

-- Sample characters
INSERT INTO public.characters (id, project_id, name, aliases, role, description, traits, dialogue_style, first_appearance_document_id, first_appearance_position, mention_count) VALUES
(
  '30000000-0000-0000-0000-000000000001',
  '10000000-0000-0000-0000-000000000001',
  '지은이',
  '{"지은", "은이"}',
  'protagonist',
  '대학교 2학년 문학과 학생. 평범해 보이지만 특별한 감수성을 가지고 있다.',
  '{"호기심 많음", "감수성 풍부", "용감함", "직관적"}',
  '자연스럽고 친근한 말투, 가끔 혼잣말을 많이 함',
  '20000000-0000-0000-0000-000000000002',
  0,
  15
),
(
  '30000000-0000-0000-0000-000000000002',
  '10000000-0000-0000-0000-000000000001',
  '달빛 남자',
  '{"은빛 눈동자의 남자", "신비로운 남자"}',
  'supporting',
  '달의 힘을 가진 신비로운 존재. 지은이만이 볼 수 있다.',
  '{"신비로움", "차분함", "보호본능", "고독함"}',
  '격식 있고 우아한 말투, 때로는 고풍스러운 표현 사용',
  '20000000-0000-0000-0000-000000000003',
  450,
  8
),
(
  '30000000-0000-0000-0000-000000000003',
  '10000000-0000-0000-0000-000000000002',
  '민수',
  '{"민수형", "수"}',
  'protagonist',
  '대학원생. 물리학을 전공하며 할아버지의 유품을 통해 시간여행을 하게 된다.',
  '{"논리적", "신중함", "책임감", "과학적 사고"}',
  '또래보다 성숙한 말투, 과학 용어를 자주 사용',
  '20000000-0000-0000-0000-000000000005',
  0,
  12
);

-- Sample character relationships
INSERT INTO public.character_relationships (id, project_id, character_a_id, character_b_id, relationship_type, description, strength) VALUES
(
  '40000000-0000-0000-0000-000000000001',
  '10000000-0000-0000-0000-000000000001',
  '30000000-0000-0000-0000-000000000001',
  '30000000-0000-0000-0000-000000000002',
  '운명적 만남',
  '지은이와 달빛 남자는 특별한 연결고리를 가지고 있다.',
  8
);

-- Sample locations
INSERT INTO public.locations (id, project_id, name, description, location_type, first_appearance_document_id, first_appearance_position, mention_count) VALUES
(
  '50000000-0000-0000-0000-000000000001',
  '10000000-0000-0000-0000-000000000001',
  '대학교 도서관',
  '지은이가 자주 찾는 조용한 공간. 달빛이 특별히 잘 들어오는 곳.',
  'indoor',
  '20000000-0000-0000-0000-000000000002',
  120,
  5
),
(
  '50000000-0000-0000-0000-000000000002',
  '10000000-0000-0000-0000-000000000002',
  '할아버지의 서재',
  '오래된 책들과 신비로운 물건들이 가득한 공간.',
  'indoor',
  '20000000-0000-0000-0000-000000000005',
  50,
  3
);

-- Sample text segments (for authorship tracking)
INSERT INTO public.text_segments (id, document_id, start_position, end_position, content, authorship_type, ai_model, confidence_score, user_reviewed) VALUES
(
  '60000000-0000-0000-0000-000000000001',
  '20000000-0000-0000-0000-000000000002',
  0,
  50,
  '지은이는 오늘도 평범한 하루를 시작했다. 대학교 2학년, 문학과에 다니는',
  'human',
  NULL,
  NULL,
  true
),
(
  '60000000-0000-0000-0000-000000000002',
  '20000000-0000-0000-0000-000000000002',
  51,
  150,
  '그녀에게는 특별할 것 없는 일상이었다. 하지만 그날 밤, 도서관에서 늦게까지 과제를 하던 중 이상한 일이 일어났다.',
  'ai_assisted',
  'claude-3-5-sonnet',
  0.85,
  true
);

-- Sample import job
INSERT INTO public.import_jobs (id, user_id, file_name, file_url, file_size, status, progress_percentage, current_stage, analysis_result) VALUES
(
  '70000000-0000-0000-0000-000000000001',
  '00000000-0000-0000-0000-000000000001',
  'sample_novel.docx',
  'https://example.com/uploads/sample_novel.docx',
  2048576,
  'completed',
  100,
  'finalizing',
  '{"characters": [{"name": "주인공", "role": "protagonist"}], "chapters": [{"title": "1장", "wordCount": 1500}]}'
);

-- Sample AI usage
INSERT INTO public.ai_usage (id, user_id, service_type, tokens_used, cost_usd, request_metadata) VALUES
(
  '80000000-0000-0000-0000-000000000001',
  '00000000-0000-0000-0000-000000000001',
  'ghost_text',
  150,
  0.0045,
  '{"model": "claude-3-5-sonnet", "context_length": 500, "suggestion_length": 25}'
),
(
  '80000000-0000-0000-0000-000000000002',
  '00000000-0000-0000-0000-000000000001',
  'chat_assistant',
  800,
  0.024,
  '{"model": "claude-3-5-sonnet", "mode": "writing_help", "message_count": 3}'
);

-- Sample chat session and messages
INSERT INTO public.chat_sessions (id, project_id, user_id, title, mode, context) VALUES
(
  '90000000-0000-0000-0000-000000000001',
  '10000000-0000-0000-0000-000000000001',
  '00000000-0000-0000-0000-000000000001',
  '캐릭터 개발 도움',
  'brainstorming',
  '{"activeCharacter": "지은이", "currentChapter": "2장", "focus": "character_development"}'
);

INSERT INTO public.chat_messages (id, session_id, role, content, context, actions, metadata) VALUES
(
  'a0000000-0000-0000-0000-000000000001',
  '90000000-0000-0000-0000-000000000001',
  'user',
  '지은이 캐릭터를 더 매력적으로 만들고 싶어요. 어떤 특징을 추가하면 좋을까요?',
  '{"selectedText": "", "currentDocument": "20000000-0000-0000-0000-000000000003"}',
  '[]',
  '{"tokensUsed": 45, "processingTime": 1200}'
),
(
  'a0000000-0000-0000-0000-000000000002',
  '90000000-0000-0000-0000-000000000001',
  'assistant',
  '지은이 캐릭터를 더 매력적으로 만들기 위한 몇 가지 제안을 드릴게요:\n\n1. **독특한 취미나 특기**: 예를 들어 별자리 관찰, 고서 수집, 또는 손글씨 캘리그래피 등\n2. **작은 습관이나 버릇**: 긴장할 때 머리카락을 만지거나, 생각할 때 펜을 돌리는 등\n3. **과거의 상처나 트라우마**: 어린 시절의 경험이 현재의 성격에 영향을 미치는\n4. **특별한 직감력**: 사람의 감정을 잘 읽거나, 위험을 미리 감지하는 능력\n\n현재 스토리에서 달빛과 관련된 신비로운 요소가 있으니, 지은이도 달이나 밤과 관련된 특별한 감수성을 가지고 있다면 어떨까요?',
  '{"suggestedCharacterTraits": ["직감력", "달빛 감수성", "고서 애호"], "relatedThemes": ["신비", "운명", "감수성"]}',
  '[{"type": "update_character", "label": "캐릭터 정보 업데이트", "payload": {"characterId": "30000000-0000-0000-0000-000000000001", "newTraits": ["직감력", "달빛에 대한 특별한 감수성"]}}]',
  '{"tokensUsed": 320, "processingTime": 2800, "confidence": 0.92}'
);