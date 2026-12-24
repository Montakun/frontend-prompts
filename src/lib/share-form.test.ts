import { describe, expect, it } from "vitest";
import { emptyShare, readFrontMatter, shareBody, shareErrors, workflowApp } from "./share-form";

const filled = {
  ...emptyShare(),
  name: " Release notes writer ",
  description: "Turns merged pull requests into release notes.",
  app: "claude code",
  text: "# Release notes\nRead the merged pull requests, group them and write one line each.",
};

describe("readFrontMatter", () => {
  it("reads plain, quoted and folded values", () => {
    expect(readFrontMatter('---\nname: pdf-tools\ndescription: "Fill in PDFs"\n---\n# Hi')).toEqual(
      {
        name: "pdf-tools",
        description: "Fill in PDFs",
      },
    );
    expect(
      readFrontMatter(
        "---\r\nname: x\r\ndescription: >-\r\n  First line\r\n  second line\r\nlicense: MIT\r\n---\r\n",
      ),
    ).toEqual({ name: "x", description: "First line second line" });
  });
  it("finds nothing in a file without front matter", () => {
    expect(readFrontMatter("# Title\nname: no")).toEqual({});
  });
});

describe("workflowApp", () => {
  it("knows n8n, ComfyUI (both exports) and Make files", () => {
    expect(workflowApp({ nodes: [], connections: {} })).toBe("n8n");
    expect(workflowApp({ last_node_id: 4, nodes: [], links: [] })).toBe("comfyui");
    expect(workflowApp({ "3": { class_type: "KSampler", inputs: {} } })).toBe("comfyui");
    expect(workflowApp({ name: "x", flow: [], metadata: {} })).toBe("make.com");
    expect(workflowApp({ hello: 1 })).toBeNull();
    expect(workflowApp([1])).toBeNull();
  });
});

describe("shareErrors", () => {
  it("asks for the required fields and a web link", () => {
    expect(shareErrors(emptyShare())).toEqual({
      name: "name",
      description: "description",
      app: "app",
      text: "text",
    });
    expect(shareErrors(filled)).toEqual({});
    expect(shareErrors({ ...filled, url: "javascript:alert(1)" })).toEqual({ url: "url" });
    expect(shareErrors({ ...filled, text: "a".repeat(20_001) })).toEqual({ text: "textTooLong" });
  });
});

describe("shareBody", () => {
  it("posts an agent prompt that brings its own skill", () => {
    const body = shareBody("workflow", {
      ...filled,
      url: "https://example.com/flow",
      file: { key: "k/1.json", name: "flow.json" },
    });
    expect(body).toMatchObject({
      kind: "agent",
      title: "Release notes writer",
      lang: "en",
      publish: true,
      newSkill: {
        name: "Release notes writer",
        type: "comfyui_workflow",
        url: "https://example.com/flow",
        fileKey: "k/1.json",
      },
    });
    expect(shareBody("skill", filled).newSkill).toEqual({
      name: "Release notes writer",
      type: "skill_md",
      description: "Turns merged pull requests into release notes.",
    });
  });
});
