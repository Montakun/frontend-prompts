"use client";

import { CloseIcon } from "@montakun/ui";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { normalizeTags } from "@/lib/post-form";

/** Free tags: Enter or a comma adds one, Backspace in the empty input takes the last away. */
export function TagInput({
  id,
  describedBy,
  tags,
  max,
  onChange,
}: {
  id: string;
  describedBy?: string;
  tags: string[];
  max?: number;
  onChange: (tags: string[]) => void;
}) {
  const t = useTranslations("post");
  const [text, setText] = useState("");

  function add(raw: string) {
    onChange(normalizeTags([...tags, ...raw.split(",")], max));
    setText("");
  }

  return (
    <div className="field flex flex-wrap items-center gap-1.5 !py-1.5">
      {tags.map((tag) => (
        <span key={tag} className="tag">
          #{tag}
          <button
            type="button"
            aria-label={t("tagRemove", { tag })}
            onClick={() => onChange(tags.filter((x) => x !== tag))}
            className="grid h-6 w-6 place-items-center"
          >
            <CloseIcon size={12} />
          </button>
        </span>
      ))}
      <input
        id={id}
        className="min-w-32 flex-1 bg-transparent py-1.5 outline-none"
        value={text}
        aria-describedby={describedBy}
        onChange={(e) => {
          if (e.target.value.includes(",")) add(e.target.value);
          else setText(e.target.value);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" && text.trim()) {
            e.preventDefault();
            add(text);
          } else if (e.key === "Backspace" && !text && tags.length) {
            onChange(tags.slice(0, -1));
          }
        }}
        onBlur={() => text.trim() && add(text)}
      />
    </div>
  );
}
