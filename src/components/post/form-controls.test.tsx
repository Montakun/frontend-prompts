// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import messages from "../../../messages/en.json";
import { type ComboGroup, Combobox } from "./combobox";
import { FieldHead } from "./field-head";
import { HelpTip } from "./help-tip";

const wrap = (node: React.ReactNode) => (
  <NextIntlClientProvider locale="en" messages={messages} timeZone="Asia/Ho_Chi_Minh">
    {node}
  </NextIntlClientProvider>
);

afterEach(cleanup);

describe("HelpTip", () => {
  it("is a labelled button described by its text, opened by click and closed by Escape", async () => {
    render(wrap(<HelpTip field="Seed" text="The random start number." example="424242" />));
    const btn = screen.getByRole("button", { name: "Help: Seed" });
    const tip = screen.getByRole("tooltip", { hidden: true });
    expect(btn.getAttribute("aria-describedby")).toBe(tip.id);
    expect(tip.textContent).toContain("Example: 424242");
    expect(tip.hidden).toBe(true);
    // fireEvent: a tap/click without jsdom's keyboard-style focus.
    fireEvent.click(btn);
    expect(tip.hidden).toBe(false);
    expect(btn.getAttribute("aria-expanded")).toBe("true");
    await userEvent.keyboard("{Escape}");
    expect(tip.hidden).toBe(true);
    // Tap to open, tap again to close (touch screens have no hover).
    fireEvent.click(btn);
    expect(tip.hidden).toBe(false);
    fireEvent.click(btn);
    expect(tip.hidden).toBe(true);
  });

  it("opens on mouse hover and closes when the mouse leaves", () => {
    render(wrap(<HelpTip field="Seed" text="t" example="e" />));
    const btn = screen.getByRole("button", { name: "Help: Seed" });
    const tip = screen.getByRole("tooltip", { hidden: true });
    fireEvent.pointerEnter(btn.parentElement!, { pointerType: "mouse" });
    expect(tip.hidden).toBe(false);
    fireEvent.pointerLeave(btn.parentElement!, { pointerType: "mouse" });
    expect(tip.hidden).toBe(true);
  });
});

describe("FieldHead", () => {
  it("keeps the accessible name clean: no asterisk; optional says so", () => {
    render(
      wrap(
        <>
          <FieldHead htmlFor="a" label="Title" required />
          <input id="a" />
          <FieldHead htmlFor="b" label="Seed" optional />
          <input id="b" />
        </>,
      ),
    );
    expect(screen.getByRole("textbox", { name: "Title" })).toBeTruthy();
    expect(screen.getByRole("textbox", { name: "Seed (optional)" })).toBeTruthy();
    expect(screen.getByText("Required")).toBeTruthy();
  });
});

const GROUPS: ComboGroup[] = [
  {
    id: "video",
    label: "Video models",
    options: [
      { id: "v1", label: "veo 3.1" },
      { id: "v2", label: "kling 3.0" },
    ],
  },
  { id: "image", label: "Image models", options: [{ id: "i1", label: "flux.2 pro" }] },
];

function Harness({ onSelect }: { onSelect: (id: string) => void }) {
  const [value, setValue] = useState("");
  return wrap(
    <>
      <label htmlFor="m">Model</label>
      <Combobox
        id="m"
        value={value}
        onInputChange={setValue}
        groups={GROUPS}
        listLabel="Model suggestions"
        onSelect={(o) => {
          onSelect(o.id);
          setValue(String(o.label));
        }}
      />
    </>,
  );
}

describe("Combobox", () => {
  it("follows the ARIA combobox pattern: opens on focus, arrows move, Enter picks, Escape closes", async () => {
    const onSelect = vi.fn();
    render(<Harness onSelect={onSelect} />);
    const input = screen.getByRole("combobox", { name: "Model" });
    expect(input.getAttribute("aria-expanded")).toBe("false");
    await userEvent.click(input);
    expect(input.getAttribute("aria-expanded")).toBe("true");
    const list = screen.getByRole("listbox", { name: "Model suggestions" });
    expect(input.getAttribute("aria-controls")).toBe(list.id);
    expect(screen.getByRole("group", { name: "Video models" })).toBeTruthy();

    await userEvent.keyboard("{ArrowDown}{ArrowDown}");
    const active = input.getAttribute("aria-activedescendant")!;
    expect(document.getElementById(active)?.textContent).toBe("kling 3.0");
    expect(document.getElementById(active)?.getAttribute("aria-selected")).toBe("true");
    await userEvent.keyboard("{ArrowUp}{ArrowUp}");
    // Wraps from the first option to the last.
    expect(document.getElementById(input.getAttribute("aria-activedescendant")!)?.textContent).toBe(
      "flux.2 pro",
    );
    await userEvent.keyboard("{Enter}");
    expect(onSelect).toHaveBeenCalledWith("i1");
    expect((input as HTMLInputElement).value).toBe("flux.2 pro");
    expect(input.getAttribute("aria-expanded")).toBe("false");

    await userEvent.type(input, " custom");
    expect(input.getAttribute("aria-expanded")).toBe("true");
    await userEvent.keyboard("{Escape}");
    expect(input.getAttribute("aria-expanded")).toBe("false");
    expect((input as HTMLInputElement).value).toBe("flux.2 pro custom");
  });

  it("picks an option with the mouse", async () => {
    const onSelect = vi.fn();
    render(<Harness onSelect={onSelect} />);
    await userEvent.click(screen.getByRole("combobox", { name: "Model" }));
    await userEvent.click(screen.getByRole("option", { name: "veo 3.1" }));
    expect(onSelect).toHaveBeenCalledWith("v1");
  });
});
