# IWE Editor - Immediate Implementation TODO

## 🚀 Quick Start Checklist

### Step 1: Install Dependencies (Day 1)
```bash
# Core editor dependencies
npm install @codemirror/state @codemirror/view @codemirror/basic-setup
npm install @codemirror/lang-markdown @codemirror/theme-one-dark
npm install react-resizable-panels
npm install zustand immer

# Optional but recommended
npm install @tanstack/react-virtual  # For virtual scrolling
npm install react-hotkeys-hook       # For keyboard shortcuts
```

### Step 2: Create Editor Route (Day 1)

1. **Add route to routes.ts**:
```typescript
route("editor/:projectId", "routes/editor.$projectId.tsx"),
```

2. **Create basic editor page**:
```typescript
// app/routes/editor.$projectId.tsx
import type { Route } from "./+types/editor.$projectId";

export function meta({ params }: Route.MetaArgs): Route.Meta {
  return [
    { title: "Editor - SonnetryAI" },
    { name: "description", content: "Write with AI assistance" }
  ];
}

export async function loader({ params, request }: Route.LoaderArgs) {
  // TODO: Load project and documents from Supabase
  const mockProject = {
    id: params.projectId,
    title: "My Novel",
    genre: "Fantasy"
  };
  
  const mockDocument = {
    id: "doc-1",
    content: "Chapter 1: The Beginning\n\nIt was a dark and stormy night...",
    lastSaved: new Date().toISOString()
  };
  
  return { project: mockProject, document: mockDocument };
}

export default function EditorPage({ loaderData }: Route.ComponentProps) {
  const { project, document } = loaderData;
  
  return (
    <div className="h-screen bg-gray-950">
      <h1>Editor Page - {project.title}</h1>
      {/* TODO: Add EditorLayout component */}
    </div>
  );
}
```

### Step 3: Create Basic Layout Components (Day 1-2)

1. **EditorLayout.tsx** - Main container
2. **EditorHeader.tsx** - Top bar with project info
3. **LeftPanel.tsx** - Sidebar with cards
4. **CenterPanel.tsx** - Main editor area
5. **RightPanel.tsx** - AI chat interface
6. **StatusBar.tsx** - Bottom status information

### Step 4: Implement Basic Text Editor (Day 2-3)

Create a simple CodeMirror wrapper:
```typescript
// app/components/editor/BasicEditor.tsx
import { useEffect, useRef } from 'react';
import { EditorView, basicSetup } from '@codemirror/basic-setup';
import { EditorState } from '@codemirror/state';
import { markdown } from '@codemirror/lang-markdown';
import { oneDark } from '@codemirror/theme-one-dark';

export function BasicEditor({ 
  initialContent, 
  onChange 
}: { 
  initialContent: string; 
  onChange: (content: string) => void;
}) {
  const editorRef = useRef<HTMLDivElement>(null);
  
  useEffect(() => {
    if (!editorRef.current) return;
    
    const state = EditorState.create({
      doc: initialContent,
      extensions: [
        basicSetup,
        markdown(),
        oneDark,
        EditorView.updateListener.of((update) => {
          if (update.docChanged) {
            onChange(update.state.doc.toString());
          }
        })
      ]
    });
    
    const view = new EditorView({
      state,
      parent: editorRef.current
    });
    
    return () => view.destroy();
  }, []);
  
  return <div ref={editorRef} className="h-full" />;
}
```

### Step 5: Set Up State Management (Day 3)

Create basic Zustand store:
```typescript
// app/stores/editorStore.ts
import { create } from 'zustand';

interface EditorStore {
  content: string;
  isDirty: boolean;
  updateContent: (content: string) => void;
  saveContent: () => Promise<void>;
}

export const useEditorStore = create<EditorStore>((set, get) => ({
  content: '',
  isDirty: false,
  
  updateContent: (content) => set({ 
    content, 
    isDirty: true 
  }),
  
  saveContent: async () => {
    // TODO: Implement save to Supabase
    console.log('Saving content...');
    set({ isDirty: false });
  }
}));
```

## 📋 Week 1 Implementation Checklist

### Day 1: Foundation
- [ ] Install all required npm packages
- [ ] Add editor route to routes.ts
- [ ] Create editor.$projectId.tsx with basic structure
- [ ] Create EditorLayout component with placeholder panels
- [ ] Test navigation to /editor/test-id works

### Day 2: Layout Implementation
- [ ] Implement react-resizable-panels layout
- [ ] Create LeftPanel with collapsible behavior
- [ ] Create CenterPanel container
- [ ] Create RightPanel with toggle functionality
- [ ] Add EditorHeader and StatusBar

### Day 3: Basic Editor
- [ ] Integrate CodeMirror with basic setup
- [ ] Implement content change handling
- [ ] Add Zustand store for editor state
- [ ] Connect editor to store
- [ ] Test basic typing and content updates

### Day 4: Sidebar Cards
- [ ] Create WritingCard component
- [ ] Create StoryCard component
- [ ] Create AIQuickCard component
- [ ] Implement card expand/collapse logic
- [ ] Add card state to store

### Day 5: Polish & Testing
- [ ] Add loading states
- [ ] Implement error boundaries
- [ ] Add keyboard shortcuts (Cmd+S for save)
- [ ] Test responsive behavior
- [ ] Deploy to staging for testing

## 🏗️ Component Structure for Week 1

```
app/
├── routes/
│   └── editor.$projectId.tsx
├── components/
│   └── editor/
│       ├── EditorLayout.tsx
│       ├── EditorHeader.tsx
│       ├── panels/
│       │   ├── LeftPanel.tsx
│       │   ├── CenterPanel.tsx
│       │   └── RightPanel.tsx
│       ├── cards/
│       │   ├── WritingCard.tsx
│       │   ├── StoryCard.tsx
│       │   └── AIQuickCard.tsx
│       ├── BasicEditor.tsx
│       └── StatusBar.tsx
└── stores/
    └── editorStore.ts
```

## 🎯 MVP Goals for Week 1

By the end of Week 1, you should have:
1. ✅ A working editor route accessible from dashboard
2. ✅ Basic 4-panel layout with resizable panels
3. ✅ Simple text editor that saves content
4. ✅ Collapsible sidebar with placeholder cards
5. ✅ Basic state management working

## 🚧 Known Limitations (OK for Week 1)

These features will be added in subsequent weeks:
- No Ghost Text yet (Week 2)
- No AI Chat functionality (Week 2)
- No auto-save (Week 2)
- No project explorer (Week 2)
- No authorship tracking (Week 3)
- No performance optimizations (Week 3)

## 💡 Pro Tips

1. **Start Simple**: Get a basic text area working before adding CodeMirror
2. **Mock Data**: Use mock data for projects/documents until API is ready
3. **Focus on Layout**: Get the panel system working well first
4. **Test Early**: Test on different screen sizes from Day 1
5. **Commit Often**: Make small, atomic commits for easy rollback

## 🔗 Quick Links

- [CodeMirror 6 Docs](https://codemirror.net/docs/)
- [React Resizable Panels](https://github.com/bvaughn/react-resizable-panels)
- [Zustand Documentation](https://github.com/pmndrs/zustand)
- [Tailwind CSS](https://tailwindcss.com/docs)

## 🎨 Design Tokens for Consistency

```css
/* Editor Theme Colors */
--editor-bg: #0a0a0a;
--editor-text: #e0e0e0;
--editor-sidebar-bg: #111111;
--editor-border: #1f1f1f;
--editor-accent: #6366f1;
--editor-ghost-text: #666666;
--editor-selection: #6366f133;
```

## 📱 Responsive Breakpoints

- **Mobile**: Hide panels, read-only mode
- **Tablet** (768px+): Show editor with collapsible panels  
- **Desktop** (1200px+): Full 4-panel layout
- **Large** (1920px+): Optimized spacing and fonts

---

**Ready to start?** Begin with Step 1 and work through the checklist. Remember: Working code > Perfect code. Get something functional first, then iterate! 🚀