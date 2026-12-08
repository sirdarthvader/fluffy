import type { PageProps } from "@fluffy-ts/core";

export default function BlogPost({ params }: PageProps) {
  return (
    <main>
      <h1>{params.slug}</h1>
      <p>
        This page is <code>src/pages/blog/[slug].tsx</code>. The match stage read{" "}
        <code>slug</code> from the URL.
      </p>
      <a href="/">Home</a>
    </main>
  );
}
