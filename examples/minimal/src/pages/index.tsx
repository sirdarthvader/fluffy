import { useState } from "react";

export default function HomePage() {
  const [count, setCount] = useState(0);

  return (
    <main>
      <h1>fluffy-ts Example App</h1>
      <p>This page is rendered on the server and hydrated in the browser.</p>
      <p>
        The button works only after hydration:{" "}
        <button onClick={() => setCount(count + 1)}>clicked {count} times</button>
      </p>
      <p>
        A page with a route param: <a href="/blog/hello">/blog/hello</a>
      </p>
      <p>Open the trace panel at the bottom right to see each stage of this request.</p>
    </main>
  );
}
