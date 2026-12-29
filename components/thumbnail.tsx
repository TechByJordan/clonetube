/**
 * A signed ImageKit frame. Next's image optimizer would fetch and store its own
 * copy of a private image, so this is a plain image element.
 */
export function Thumbnail({ src, alt = "" }: { src: string; alt?: string }) {
  return (
    <span className="block aspect-video overflow-hidden rounded-md bg-raised">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={alt} loading="lazy" className="size-full object-cover" />
    </span>
  );
}
