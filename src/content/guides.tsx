import Link from "next/link";
import { drawnKeys, GarmentFlat } from "@/components/GarmentFlat";
import { CONDITION_GUIDE } from "@/lib/condition-guide";

export interface Guide {
  slug: string;
  title: string;
  /** The <title>, without the shop name. */
  metaTitle: string;
  description: string;
  summary: string;
  published: string;
  updated: string;
  sources: { label: string; href: string }[];
  Body: () => React.ReactNode;
}

const inches = (n: number) => (n / 2.54).toFixed(1).replace(/\.0$/, "");

function Table({ head, rows, caption }: { head: string[]; rows: (string | number)[][]; caption: string }) {
  return (
    <div className="mb-4 max-w-[68ch] overflow-x-auto" tabIndex={0} role="group" aria-label={caption}>
      <table className="w-full text-left text-[15px]">
        <caption className="pb-2 text-left text-sm text-on-surface-variant">{caption}</caption>
        <thead className="border-b border-on-surface text-sm">
          <tr>
            {head.map((h) => (
              <th key={h} scope="col" className="py-2 pr-4 align-bottom">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r[0]} className="border-b border-outline-variant">
              {r.map((c, i) => (
                <td key={i} className="py-2.5 pr-4 align-top tabular-nums">
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const Drawing = ({ category, caption }: { category: string; caption: string }) => (
  <figure className="flat mb-6 max-w-[68ch] bg-surface-container-low p-5">
    <GarmentFlat category={category} named={drawnKeys(category)} className="mx-auto h-auto w-full max-w-[420px]" />
    <figcaption className="mt-3 text-center text-sm text-on-surface-variant">{caption}</figcaption>
  </figure>
);

export const GUIDES: Guide[] = [
  {
    slug: "how-to-measure-clothes",
    title: "How to measure clothes: pit to pit, length and inside leg",
    metaTitle: "Pit to Pit: How to Measure Clothes That Fit",
    description: "What pit to pit means, how to measure a top or jeans laid flat, and a cm and inches chart for turning pit to pit into a chest size.",
    summary: "What pit to pit means, where to put the tape, and a chart for turning it into a chest size.",
    published: "2026-12-23",
    updated: "2026-12-23",
    sources: [
      { label: "Rokit, Size Guide (doubles pit to pit for chest)", href: "https://www.rokit.co.uk/pages/size-guide-care" },
      { label: "TOFFS, What is pit to pit measurement?", href: "https://blogs.toffs.com/the-terrace/what-is-pit-to-pit-measurement.html" },
    ],
    Body: () => (
      <>
        <p>
          Pit to pit is the distance across the front of a top, from the bottom of one armhole to the bottom of the other, with
          the garment lying flat. Double it and you have the distance all the way round the chest of the garment.
        </p>
        <p>
          The easiest way to use it: find a top you like the fit of, measure it the same way, and compare the two numbers. That
          works better than any size chart, because it already includes how loose you like things.
        </p>
        <h2>How to measure a top</h2>
        <Drawing category="vintage-tees" caption="Where each measurement goes on a T-shirt." />
        <ol>
          <li>Lay it on a table or a hard floor, front up. Close any zip or buttons. Smooth it out without stretching it.</li>
          <li>
            <strong>Pit to pit:</strong> put the tape where the sleeve seam meets the side seam, and go straight across to the
            same point on the other side.
          </li>
          <li>
            <strong>Length:</strong> start at the highest point of the shoulder, beside the collar, and go straight down to the
            hem.
          </li>
          <li>
            <strong>Shoulder to shoulder:</strong> go across the back from one shoulder seam to the other. Raglan sleeves have no
            shoulder seam, so skip it.
          </li>
          <li>
            <strong>Sleeve:</strong> go from the shoulder seam to the end of the cuff. On a raglan, some sellers start at the
            collar, so check which they mean.
          </li>
        </ol>
        <h2>Pit to pit to chest size chart</h2>
        <Table
          caption="Chest here is the garment’s own, not your body’s."
          head={["Pit to pit", "Garment chest (cm)", "Garment chest (inches)"]}
          rows={[46, 48, 50, 52, 54, 56, 58, 60, 62, 64, 66].map((n) => [`${n} cm (${inches(n)} in)`, `${n * 2} cm`, `${inches(n * 2)} in`])}
        />
        <p>
          A garment has to be bigger than you are. As a rough guide, a T-shirt that’s 5 to 10 cm bigger round the chest than your
          body sits close, and 15 cm or more starts to look loose. Jackets need more, because of what goes under them.
        </p>
        <h2>How to measure jeans and trousers</h2>
        <Drawing category="trousers-denim" caption="Where each measurement goes on jeans." />
        <ol>
          <li>Button them up and lay them flat, with the front and back of the waistband level.</li>
          <li>
            <strong>Waist:</strong> go straight across the top of the waistband. Double it for the full waist.
          </li>
          <li>
            <strong>Hip:</strong> go across the widest part, just above where the legs split. Double it for the full hip.
          </li>
          <li>
            <strong>Front rise:</strong> go from the crotch seam up to the top of the waistband. A longer rise sits higher on you.
          </li>
          <li>
            <strong>Inside leg:</strong> go from the crotch seam down the inside of the leg to the hem.
          </li>
          <li>
            <strong>Leg opening:</strong> go across the hem of one leg.
          </li>
        </ol>
        <h2>Mistakes that throw the numbers off</h2>
        <ul>
          <li>Comparing pit to pit with your body’s chest size. One is half of a garment and the other is all of you.</li>
          <li>Measuring something stretchy while pulling it tight.</li>
          <li>
            Not checking whether a seller’s “chest” is flat or doubled. Some shops list one and some the other.
          </li>
          <li>Mixing up inches and centimetres. One inch is 2.54 cm.</li>
        </ul>
        <p>
          Every piece in our shop lists the flat measurements that apply to it, in both centimetres and inches. Not sure how old
          sizes compare with new ones? Read <Link href="/guides/vintage-sizing">our guide to vintage sizing</Link>.
        </p>
      </>
    ),
  },
  {
    slug: "vintage-sizing",
    title: "Vintage sizing: why the label can’t tell you if it fits",
    metaTitle: "Vintage Sizing vs Modern Sizes: How to Buy the Right Fit",
    description: "Why vintage clothes fit smaller or larger than the label says, why there’s no reliable conversion chart, and how to find your size in three steps.",
    summary: "Why old labels mislead, why no conversion chart is reliable, and what to do instead.",
    published: "2026-12-23",
    updated: "2026-12-23",
    sources: [
      { label: "Levi’s SecondHand, Size guide", href: "https://secondhand.levi.com/pages/size-guide" },
      { label: "TIME, The Bizarre History of Women’s Clothing Sizes", href: "https://time.com/3532014/women-clothing-sizes-history" },
    ],
    Body: () => (
      <>
        <p>
          Vintage clothes often fit differently from the size on the label, and usually smaller. There’s no chart that converts old
          sizes to new ones reliably, because sizes changed at different times for different brands. Measurements are the only
          thing that carries over.
        </p>
        <h2>Why old sizes don’t match new ones</h2>
        <ul>
          <li>
            <strong>Sizes have moved.</strong> When the United States published a standard for women’s sizes in 1958, a size 8 meant a
            31-inch bust and a 23.5-inch waist. Few shops would call that an 8 now.
          </li>
          <li>
            <strong>Jeans have moved too.</strong> Levi’s says on its own second-hand site that a pair labelled 29 today might have
            been a 32 in the 1990s.
          </li>
          <li>
            <strong>Washing changes things.</strong> Cotton shrinks and knits stretch. After decades, two tees that started the same
            may not match.
          </li>
          <li>
            <strong>Things get altered.</strong> Hems are taken up and waists are taken in, and the label stays the same.
          </li>
          <li>
            <strong>The label may be from somewhere else.</strong> A women’s US size is a lower number than the UK size for the same
            body, and a lot of vintage in the UK was first sold in America.
          </li>
        </ul>
        <h2>How to find your size in three steps</h2>
        <ol>
          <li>
            Pick something you own that fits the way you want, of the same type. Use a sweatshirt for a sweatshirt and jeans for
            jeans.
          </li>
          <li>
            Lay it flat and <Link href="/guides/how-to-measure-clothes">measure it</Link>. For a top, start with pit to pit and
            length. For trousers, start with waist, front rise and inside leg.
          </li>
          <li>
            Compare those with the listing. Within a centimetre or two, it’ll fit much like yours does.
          </li>
        </ol>
        <h2>Which measurement matters most</h2>
        <Table
          caption="Check these first. They’re the hardest to put right."
          head={["Type", "Check first", "Then"]}
          rows={[
            ["T-shirts", "Pit to pit", "Length, since old tees can be short"],
            ["Sweatshirts and hoodies", "Pit to pit and length", "Sleeve"],
            ["Jackets", "Pit to pit, compared with a jacket you layer under", "Shoulder and sleeve"],
            ["Jeans and trousers", "Waist and front rise together", "Inside leg, which can be shortened"],
          ]}
        />
        <h2>Buying oversized on purpose</h2>
        <p>
          Don’t just go up two sizes. A bigger label can bring more length and longer sleeves along with the width. Decide how much
          wider you want it, add that to the pit to pit of a top you own, and check the length still works.
        </p>
        <h2>Men’s, women’s and unisex</h2>
        <p>
          The section a piece was first sold in says little about who can wear it now. Buttons and labels differ, but a pit to pit
          is the same number whoever puts it on. Most of what we sell is unisex.
        </p>
      </>
    ),
  },
  {
    slug: "how-to-tell-if-a-t-shirt-is-vintage",
    title: "How to tell if a T-shirt is really vintage",
    metaTitle: "How to Tell If a T-Shirt Is Vintage: Stitching and Tags",
    description: "Single stitch, neck tags, care labels, country names and print: which clues help to date a T-shirt, which are easy to fake, and what each can’t prove.",
    summary: "Stitching, tags, care labels and print: what each clue tells you, and what it can’t prove.",
    published: "2026-12-23",
    updated: "2026-12-23",
    sources: [
      { label: "US Federal Register, Care Labeling Rule history (1971, 1983, 1997)", href: "https://www.govinfo.gov/content/pkg/FR-2000-08-02/html/00-19491.htm" },
      { label: "US Federal Trade Commission, RN database", href: "https://rn.ftc.gov" },
      { label: "Cornell University, ILGWU union label timeline", href: "https://ilgwu.ilr.cornell.edu/timeline/union-label-timeline.html" },
      { label: "Thrifted, How to Date Vintage Clothing", href: "https://www.thrifted.com/blogs/the-edit/how-to-date-vintage-clothing-best-online-resources" },
    ],
    Body: () => (
      <>
        <p>
          No single detail proves a T-shirt’s age. Look at the stitching, the tag, the care label and the print together. If they all
          point to the same years, that’s a good sign. If one doesn’t fit, find out why before you pay for it.
        </p>
        <h2>Single stitch or double stitch</h2>
        <p>
          Look at the sleeve hem and the bottom hem. One line of stitching is called single stitch. Two lines side by side is double
          stitch. Single stitch was common on tees into the early 1990s, and double stitch took over around the middle of that
          decade.
        </p>
        <p>
          Guides disagree on the exact year, because factories changed over at different times. Some new tees are also made with a
          single stitch for the look. Treat it as a hint.
        </p>
        <h2>Clues on the tag</h2>
        <ul>
          <li>
            <strong>Care instructions.</strong> The US first required care labels under a rule issued in December 1971. A US tee with
            no care instructions, and no sign of a missing tag, may be older than that.
          </li>
          <li>
            <strong>Symbols with no words.</strong> The US only began allowing care symbols in place of written instructions in 1997. An
            American-market tag with symbols alone is unlikely to be from the 1980s. Europe used symbols much earlier, so this
            doesn’t work for European tags.
          </li>
          <li>
            <strong>Countries that no longer exist.</strong> West Germany was reunified with the East in October 1990, the USSR ended in
            1991, and Czechoslovakia split at the start of 1993. A tag naming one of them was made before then, or soon after from old
            labels.
          </li>
          <li>
            <strong>An RN number.</strong> This identifies a US company, and you can look it up free on the Federal Trade Commission’s
            website. It tells you who, not when: a company can keep the same number for decades.
          </li>
          <li>
            <strong>A union label.</strong> US garment unions changed their labels over the years. Cornell University keeps a timeline of
            the ILGWU’s.
          </li>
        </ul>
        <h2>Clues in the print</h2>
        <ul>
          <li>
            A copyright year gives the earliest the design could have been printed. Reprints often carry the original year, so it
            doesn’t give you the latest.
          </li>
          <li>Real wear is uneven. Look for more fading at the shoulders and more cracking where the cloth folds.</li>
          <li>Print that’s cracked in a neat, repeating pattern may have been made to look that way.</li>
        </ul>
        <h2>When a tag and a shirt don’t match</h2>
        <p>
          Tags can be cut out and sewn into something else. Check that the thread and wear on the tag match the collar around it, and
          that the printed size makes sense against the <Link href="/guides/how-to-measure-clothes">real measurements</Link>.
        </p>
        <h2>What to ask a seller</h2>
        <ol>
          <li>Can I see the neck tag, front and back?</li>
          <li>Can I see the sleeve hem and bottom hem up close?</li>
          <li>What’s the pit to pit and the length?</li>
          <li>What makes you think it’s from that year?</li>
        </ol>
        <p>
          For a rare tee at a high price, get an opinion from a specialist in that band, brand or team before you buy. A guide like this
          one can rule things out, but it can’t authenticate a shirt.
        </p>
      </>
    ),
  },
  {
    slug: "how-to-wash-vintage-clothes",
    title: "How to wash vintage clothes without ruining them",
    metaTitle: "How to Wash Vintage Clothes and Get Rid of the Smell",
    description: "How to wash vintage tees, denim, wool and nylon safely, get rid of an old clothes smell, dry them without shrinking and keep moths away.",
    summary: "Tees, denim, wool and nylon, plus how to shift the old clothes smell and keep moths away.",
    published: "2026-12-23",
    updated: "2026-12-23",
    sources: [
      { label: "Which?, Washing symbols explained", href: "https://www.which.co.uk/reviews/washing-machines/article/washing-symbols-explained-aXkjx1J2v8nK" },
      { label: "Rokit, Clothing care", href: "https://www.rokit.co.uk/pages/clothing-care" },
      { label: "George Washington University Museum, caring for textiles", href: "https://museum.gwu.edu/node/6946" },
      { label: "Australian War Memorial, textile conservation", href: "https://www.awm.gov.au/about/our-work/projects/conservation/textiles" },
    ],
    Body: () => (
      <>
        <p>
          Most cotton tees, sweatshirts and jeans can go in the machine inside out, at 30°C, on a gentle cycle, and then dry in the
          air. Wash wool, silk and anything fragile by hand or take it to a cleaner. If a label gives instructions, follow those
          first.
        </p>
        <h2>Before you wash anything</h2>
        <ul>
          <li>Read the care label. If there isn’t one, assume it’s delicate.</li>
          <li>Check for loose seams, small holes and buttons on their last thread. Mend them first, because washing makes them worse.</li>
          <li>Dab a hidden spot with a damp white cloth. If colour comes off, wash it on its own in cold water, or don’t wash it.</li>
          <li>Ask whether it needs washing at all. A day on a hanger by an open window is often enough.</li>
        </ul>
        <h2>By type</h2>
        <Table
          caption="For pieces in sound condition. The care label comes first."
          head={["What it is", "How to wash it", "What to avoid"]}
          rows={[
            ["Printed cotton tee", "Inside out, 30°C, gentle cycle", "Ironing the print, tumble drying"],
            ["Sweatshirt or hoodie", "Inside out, 30°C, zips done up", "High heat, which shrinks cotton and hardens print"],
            ["Jeans and denim", "Inside out, cool, with dark colours only", "Hot water, long soaks if you want to keep the colour"],
            ["Wool knit", "By hand in cool water with wool detergent. Dry flat", "Wringing, hanging it wet, biological detergent"],
            ["Nylon or polyester sportswear", "Cool, gentle, little detergent", "Irons, tumble dryers, fabric softener"],
            ["Leather and suede", "Wipe down, or use a leather cleaner", "The washing machine"],
            ["Silk, velvet, beading", "A cleaner who knows old fabrics", "Guessing"],
          ]}
        />
        <h2>How to get rid of the old clothes smell</h2>
        <ol>
          <li>Hang it outside in the shade for a day or two. Strong sun fades colour.</li>
          <li>
            Still there? If the fabric can be washed, soak it for half an hour in cool water with a cup of white vinegar, then wash as
            normal. Never mix vinegar with bleach.
          </li>
          <li>If it can’t be washed, seal it in a bag beside an open tub of bicarbonate of soda for a few days. Don’t let them touch.</li>
          <li>If the smell is damp or mould, look for spots and keep it away from your other clothes until it’s been cleaned.</li>
        </ol>
        <h2>Drying and storing</h2>
        <ul>
          <li>Skip the tumble dryer. Heat shrinks cotton and cracks old print.</li>
          <li>Dry knits flat on a towel, so their own weight doesn’t stretch them.</li>
          <li>Fold heavy knits. Hang jackets on wide hangers.</li>
          <li>Keep everything clean, dry and out of the sun. Moths go for wool and fur most of all, and prefer it dirty.</li>
        </ul>
        <h2>If you find moths</h2>
        <p>
          Museums use freezing to kill moths and their eggs. Seal the piece in a plastic bag, freeze it, and let it thaw fully before
          you open the bag. Don’t do this with brittle silk or anything painted. A home freezer isn’t as cold as a museum’s, so leave
          it in for a couple of weeks and check it again later.
        </p>
      </>
    ),
  },
  {
    slug: "what-counts-as-vintage",
    title: "What counts as vintage? Vintage, retro, second-hand and deadstock",
    metaTitle: "What Counts as Vintage Clothing? Vintage vs Retro",
    description: "How old clothes need to be to count as vintage, and the difference between vintage, retro, second-hand, deadstock and reworked, in plain words.",
    summary: "How old is old enough, and what sellers mean by retro, deadstock and reworked.",
    published: "2026-12-23",
    updated: "2026-12-23",
    sources: [
      { label: "Mental Floss, What makes something vintage?", href: "https://www.mentalfloss.com/history/what-makes-something-vintage" },
      { label: "Vestiaire Collective, Vintage and retro clothing", href: "https://us.vestiairecollective.com/journal/vestiaire-asks-what-s-the-difference-between-vintage-and-retro-clothing/" },
      { label: "NZ Herald Viva, Vintage vs second-hand", href: "https://www.nzherald.co.nz/viva/fashion/vintage-vs-secondhand-why-getting-the-semantics-correct-matters/XV4Y6N3OWJDFHLOBKBZ753TBTY" },
    ],
    Body: () => (
      <>
        <p>
          Most people in the trade call clothes vintage once they’re at least 20 years old. It’s a convention and not a rule, so
          sellers use it differently. By that count, something made in the early 2000s is vintage now. Some specialists hold out for 50
          years.
        </p>
        <h2>The words sellers use</h2>
        <Table
          caption="One piece can be more than one of these."
          head={["Word", "What it means", "Tells you its age?"]}
          rows={[
            ["Vintage", "Made in an earlier era, usually 20 years ago or more", "Roughly"],
            ["Antique", "Usually 100 years old or more", "Yes"],
            ["Retro", "Made to look like an earlier style. It can be brand new", "No"],
            ["Second-hand or pre-loved", "Someone owned it before. It could be from last year", "No"],
            ["Deadstock", "Old stock that was never sold or worn, sometimes with its tags", "Only that it’s unworn"],
            ["Reworked", "Cut up or altered into something new, often from vintage cloth", "No"],
            ["Reproduction", "A new copy of an old design", "It’s new"],
          ]}
        />
        <h2>Vintage and second-hand aren’t the same</h2>
        <p>
          Nearly all vintage is second-hand, apart from deadstock. Most second-hand clothing isn’t vintage. If age matters to you,
          look for a decade or a reason in the listing, not just the word.
        </p>
        <h2>“Vintage style” means new</h2>
        <p>
          “Vintage style”, “vintage wash” and “retro fit” describe how something looks. Shops use them for new clothes, and there’s
          nothing wrong with that as long as it’s clear. It’s worth reading twice when you’re paying for the real thing.
        </p>
        <h2>How to check</h2>
        <p>
          Tags, stitching and care labels all help. Start with{" "}
          <Link href="/guides/how-to-tell-if-a-t-shirt-is-vintage">how to tell if a T-shirt is really vintage</Link>. If you want to know
          about a piece of ours, <Link href="/contact">ask us</Link>. We’ll tell you what we know, and say so if we don’t.
        </p>
      </>
    ),
  },
  {
    slug: "vintage-condition-grades",
    title: "Vintage condition grades, and what ours mean",
    metaTitle: "Vintage Clothing Condition Grades Explained",
    description: "What Excellent, Very Good and Good mean on vintage clothing, why the same grade differs between sellers, and what to check before you buy.",
    summary: "What Excellent, Very Good and Good mean here, and what to check with any seller.",
    published: "2026-12-23",
    updated: "2026-12-23",
    sources: [
      { label: "eBay UK, Vintage Clothing Buying Guide", href: "https://pages.ebay.co.uk/buy/guides/vintage-clothing-buying-guide/" },
      { label: "Shelter, Condition guide", href: "https://shop.shelter.org.uk/pages/condition-guide" },
    ],
    Body: () => (
      <>
        <p>
          There’s no shared standard for grading vintage clothes. One seller’s “Excellent” is another’s “Good”. A grade is only useful
          alongside photos and a list of flaws.
        </p>
        <h2>What our grades mean</h2>
        <Table caption="We use three." head={["Grade", "What to expect"]} rows={CONDITION_GUIDE.map((c) => [c.label, c.meaning])} />
        <p>
          If there’s a mark, a repair or a missing button, it’s written on the product page under Condition. If we missed something,
          that’s ours to put right. See <Link href="/returns">returns and refunds</Link>.
        </p>
        <h2>Wear or flaw?</h2>
        <Table
          caption="A rough way to think about it. Both should be described if you’d notice them."
          head={["Usually wear", "Usually a flaw"]}
          rows={[
            ["Even fading", "A stain"],
            ["Fine cracks in a print", "Print missing in patches"],
            ["Softened cuffs", "A torn or stretched cuff"],
            ["Light bobbling on a knit", "A hole or a pulled thread"],
            ["Creases in leather", "A split seam or a broken zip"],
          ]}
        />
        <h2>What to check in the photos</h2>
        <ul>
          <li>Collar and cuffs, front and back.</li>
          <li>Under the arms, where sweat marks and split seams start.</li>
          <li>Elbows, knees and the inside of the thighs on jeans.</li>
          <li>The zip, done up and undone.</li>
          <li>The hem, for repairs and shortening.</li>
        </ul>
        <h2>If the photos don’t show it, ask</h2>
        <p>
          A good seller will send another photo or measure something again. You can <Link href="/contact">ask us</Link> about any piece
          before you buy it.
        </p>
      </>
    ),
  },
];

export const guideBySlug = (slug: string) => GUIDES.find((g) => g.slug === slug);
