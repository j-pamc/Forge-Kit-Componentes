/**
 * The ForgeKC wordmark: a terminal prompt, the full name in the mono face and a block cursor on
 * the last letter. Narrow screens show the compact mark (the prompt and a cursor on the F), the
 * same drawing as the favicon. The visible text is decorative; the accessible name is the brand.
 */
export function SiteLogo() {
  return (
    <span className="site-logo" role="img" aria-label="ForgeKC">
      <span className="site-logo__prompt" aria-hidden="true">
        &gt;
      </span>
      <span className="site-logo__full" aria-hidden="true">
        Forge Kit Component<span className="site-logo__cursor">s</span>
      </span>
      <span className="site-logo__compact" aria-hidden="true">
        <span className="site-logo__cursor">F</span>
      </span>
    </span>
  );
}
