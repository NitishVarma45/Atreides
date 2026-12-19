# FightSense UI source

React + Vite + Tailwind CSS v4 + shadcn/ui conventions, with the Watermelon UI
`card-split-accordian` component (`src/components/watermelon/card-split-accordian.tsx`).

```
npm install
npm run dev      # http://localhost:5173, proxies /api to python server.py on :8000
npm run build    # builds one self-contained file and copies it to ../index.html
```

- Dashboard numbers: `src/lib/dash.ts`
- Colours and fonts: `src/index.css`
- Detect tab: `src/features/detect/DetectView.tsx`
- Dashboard tab: `src/features/dashboard/`

To add more shadcn or Watermelon components: `npx shadcn@latest add <url-or-name>` (components.json is set up).
