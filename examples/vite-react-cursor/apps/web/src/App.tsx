import { env } from "./env";

export function App() {
  return (
    <main>
      <h1>vite-react-cursor</h1>
      <p>Scaffolded by Lockstep. API base: {env.VITE_API_BASE_URL}</p>
    </main>
  );
}
