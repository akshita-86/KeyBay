# KeyBay Project Rules

1. **Strict AI Boundary:** The LLM is ONLY allowed to read mechanic notes and return structured JSON. Never let the AI write to the database, approve orders, or decide warranty rules.
2. **Deterministic Money & Locks:** All warranty checks (blocking aftermarket parts on OEM Warranty ROs) and duplicate-order locks (PostgreSQL SELECT FOR UPDATE) must be written in pure, strict Python/SQL—never AI.
3. **Tablet + Keyboard Support:** Every keyboard shortcut in React (Up/Down, 1/2, S, H, Enter) must also be rendered as a normal clickable button so it works on tablets.
4. **Keep It Simple:** Do not over-engineer. Use clean, beginner-friendly folder structures and clear comments.
