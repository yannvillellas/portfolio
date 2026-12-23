import type { SkillCategory } from "@/data/skills";
import AboutRow from "./AboutRow";

interface SkillListProps {
  categories: SkillCategory[];
  language: "en" | "fr";
}

export default function SkillList({ categories, language }: SkillListProps) {
  return (
    <div className="border-t border-line">
      {categories.map((category) => (
        <AboutRow key={category.key} label={category.label[language]}>
          <p className="text-sm text-ink">
            {typeof category.items === "string"
              ? category.items
              : category.items[language]}
          </p>
        </AboutRow>
      ))}
    </div>
  );
}
