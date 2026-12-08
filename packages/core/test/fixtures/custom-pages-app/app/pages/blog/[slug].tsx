export default function Post({ params }: { params: { slug: string } }) {
  return <h1>{`post ${params.slug}`}</h1>;
}
