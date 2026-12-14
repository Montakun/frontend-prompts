import { getTranslations } from "next-intl/server";
import { env } from "@/lib/env";

type Section = { title: string; body: string[] };

/** Privacy Policy and Terms: plain text from messages/<locale>.json, one list of sections each. */
export async function LegalPage({ namespace }: { namespace: "privacy" | "terms" }) {
  const t = await getTranslations(namespace);
  const legal = await getTranslations("legal");
  const sections = t.raw("sections") as Section[];
  const email = env().CONTACT_EMAIL;
  const contact = email
    ? legal.rich("contactEmail", {
        email: () => (
          <a className="underline underline-offset-2" href={`mailto:${email}`}>
            {email}
          </a>
        ),
      })
    : legal("contactSettings");

  return (
    <article className="wrap py-10 md:py-16">
      <h1 className="font-display text-[40px] font-extrabold tracking-tight md:text-[44px]">
        {t("title")}
      </h1>
      <p className="text-ink-muted mt-2 font-mono text-xs tracking-[0.06em]">
        {legal("updated", { date: legal("updatedDate") })}
      </p>
      <p className="mt-6 max-w-[70ch] leading-relaxed">{t("intro")}</p>
      {sections.map((s, i) => (
        <section key={i} className="mt-8 max-w-[70ch]">
          <h2 className="font-display text-xl font-bold">
            {i + 1}. {s.title}
          </h2>
          {s.body.map((p, j) => (
            <p key={j} className="mt-3 leading-relaxed">
              {p}
            </p>
          ))}
        </section>
      ))}
      <section className="mt-8 max-w-[70ch]">
        <h2 className="font-display text-xl font-bold">
          {sections.length + 1}. {legal("contactTitle")}
        </h2>
        <p className="mt-3 leading-relaxed">{contact}</p>
      </section>
    </article>
  );
}
