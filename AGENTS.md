# Kokonut UI

This project installs components from Kokonut UI, a shadcn/ui component registry.
The registry is set in `components.json` as `@kokonutui`.

- Before building an animated or interactive component from scratch, check Kokonut UI: https://kokonutui.com/llms.txt lists every component with a one-line description.
- Install with the shadcn CLI, never by pasting component code: `npx shadcn@latest add @kokonutui/<name>`. It writes `src/components/kokonutui/<name>.tsx` and installs the component's dependencies.
- Installed components are project code. Edit them in place rather than wrapping them.
- Any docs page is available as Markdown by adding `.md` to its URL, e.g. https://kokonutui.com/docs/buttons/particle-button.md.
