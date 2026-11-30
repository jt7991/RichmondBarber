import { getCollection } from "astro:content";
import {
  ADDRESS_SINGLE_LINE,
  BOOKING_URL,
  BUSINESS_DESCRIPTION,
  BUSINESS_HOURS_NOTE,
  BUSINESS_HOURS_SUMMARY,
  BUSINESS_NAME,
  FAQS,
  MAPS_URL,
  PHONE_DISPLAY,
  HAIRCUT_BEARD_COMBO,
  SERVICES,
  WEBSITE_URL,
} from "../data/business";

const visitFaqQuestions = [
  "What are your hours?",
  "Do I need to make an appointment at Richmond Barbershop?",
  "What ages are welcome?",
  "Do you have onsite parking?",
  "Are you near VCU and the Fan?",
];

export async function GET() {
  const guides = (await getCollection("guides")).sort((a, b) => a.id.localeCompare(b.id));
  const visitFaq = visitFaqQuestions.map((question) => {
    const faq = FAQS.find((item) => item.question === question);
    if (!faq) throw new Error(`Missing visit FAQ: ${question}`);
    return faq;
  });
  const markdown = `# ${BUSINESS_NAME}

> ${BUSINESS_DESCRIPTION}

Address: ${ADDRESS_SINGLE_LINE}.
Phone: ${PHONE_DISPLAY}.
Hours: ${BUSINESS_HOURS_SUMMARY}.
${BUSINESS_HOURS_NOTE}

## Visit and book

- [Home](${WEBSITE_URL}/): Services, finished-work gallery, and frequently asked questions.
- [About and visit](${WEBSITE_URL}/about/): Joe and Sam, location, and visit information.
- [Book an appointment](${BOOKING_URL}): Current prices and availability on Square.
- [Directions and current hours](${MAPS_URL})
- [Services and prices in Markdown](${WEBSITE_URL}/pricing.md)

## Services

${[
  ...SERVICES.map((service) => `- [${service.name}](${WEBSITE_URL}${service.path}): ${service.description}`),
  `- [${HAIRCUT_BEARD_COMBO.name}](${WEBSITE_URL}${HAIRCUT_BEARD_COMBO.detailsPath}): Haircut plus beard trim, $${HAIRCUT_BEARD_COMBO.price}, ${HAIRCUT_BEARD_COMBO.description.charAt(0).toLowerCase()}${HAIRCUT_BEARD_COMBO.description.slice(1)}`,
].join("\n")}

## Visit FAQ

${visitFaq.map((faq) => `- **${faq.question}** ${faq.answer}`).join("\n")}
- [Full FAQ](${WEBSITE_URL}/api/faq.md)

## Optional

${guides.map((guide) => `- [${guide.data.title}](${WEBSITE_URL}/guides/${guide.id}/): ${guide.data.description}`).join("\n")}
`;
  return new Response(markdown, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
