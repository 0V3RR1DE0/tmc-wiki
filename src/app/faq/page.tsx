export default function FaqPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-12">
      <h1 className="text-3xl font-heading font-bold text-[var(--color-dusty-lavender-50)] mb-8">Frequently Asked Questions</h1>
      
      <div className="prose prose-invert prose-p:text-[var(--color-slate-grey-300)] prose-headings:text-[var(--color-dusty-lavender-200)] prose-a:text-[var(--color-muted-teal-400)] max-w-none">
        <h3>What is TMC Archive?</h3>
        <p>A centralized repository for technical Minecraft knowledge, mechanics, and .litematica files.</p>
        
        <h3>Who can contribute?</h3>
        <p>Anyone with an account! Submitting schematics or wiki articles puts them into a pending review queue to ensure quality.</p>

        <h3>How do I submit a schematic?</h3>
        <p>Read our full <a href="/submit-guide">Submit Guide</a> for a step-by-step walkthrough.</p>

        <h3>Are schematics safe to use?</h3>
        <p>While editors review files, downloading community files always carries some risk. We encourage reading the comments and checking the author&apos;s reputation.</p>
        {/* ... Include the rest of the requested FAQ answers similarly ... */}
      </div>
    </div>
  );
}