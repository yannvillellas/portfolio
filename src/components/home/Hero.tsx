import { getTranslations } from "next-intl/server";
import Container from "@/components/layout/Container";
import Heading from "@/components/ui/Heading";
import Prose from "@/components/ui/Prose";

export default async function Hero() {
  const t = await getTranslations("HomePage");

  return (
    <section className="relative flex min-h-svh flex-col pt-32 md:pt-40 lg:pt-52">
      <Container className="relative">
        <div data-hero-copy className="flex max-w-2xl flex-col gap-4">
          <Heading
            level="h1"
            variant="hero"
            className="entrance entrance-title"
          >
            {t("title")}
          </Heading>
          <Prose className="entrance entrance-subtitle">
            <p>{t("heroSubtitle")}</p>
          </Prose>
        </div>
      </Container>
    </section>
  );
}
