import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import App from "../App";
import { ShapChart } from "../components/ShapChart";
import { ALL_FEATURES } from "../features";

const patient = (v: number) => Object.fromEntries(ALL_FEATURES.map((f) => [f, v]));
const MODEL_INFO = {
  model: "logistic_regression", threshold: 0.2074,
  test_metrics: { roc_auc: 0.996, precision: 0.9318, recall: 0.9762, confusion_matrix: { tn: 69, fp: 3, fn: 1, tp: 41 } },
};
const prediction = (p: number) => ({
  prediction: p >= 0.2074 ? "malignant" : "benign",
  probability_malignant: p,
  threshold: 0.2074,
  explanation: { base_value: 0, top_contributions: [
    { feature: "worst_symmetry", value: 0.4, shap_value: 1.73, direction: "towards malignant" },
    { feature: "worst_texture", value: 23.75, shap_value: -0.76, direction: "towards benign" },
  ] },
  disclaimer: "Educational project.",
});

/** Fake API: malignant sample = 0.9 probability; predictions depend on mean_radius. */
function mockApi() {
  const predictBodies: Record<string, number>[] = [];
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
    const url = String(input);
    const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status });
    if (url === "/model-info") return json(MODEL_INFO);
    if (url === "/examples") return json({ malignant: patient(20), benign: patient(5) });
    if (url.startsWith("/predict")) {
      const body = JSON.parse(String(init?.body));
      predictBodies.push(body);
      if (body.mean_radius === 99) {
        return json({ detail: [{ loc: ["body"], msg: "Value error, worst_radius must be >= mean_radius" }] }, 422);
      }
      return json(prediction(body.mean_radius >= 10 ? 0.9 : 0.05));
    }
    return json({}, 404);
  });
  return predictBodies;
}

describe("App", () => {
  it("shows the model card from /model-info", async () => {
    mockApi();
    render(<App />);
    const card = await screen.findByRole("region", { name: "How reliable is this model?" });
    expect(within(card).getByText("Tested on 114 patients it never saw during training", { exact: false })).toBeInTheDocument();
    expect(within(card).getByText("missed", { exact: false })).toHaveTextContent("1 missed");
  });

  it("predicts a sample in one click and re-predicts as values change", async () => {
    const calls = mockApi();
    render(<App />);
    await userEvent.click(await screen.findByRole("button", { name: "Malignant sample" }));
    expect(await screen.findByText("Malignant")).toBeInTheDocument();
    expect(calls).toHaveLength(1);

    fireEvent.change(screen.getByRole("textbox", { name: /Radius/ }), { target: { value: "5" } });
    expect(await screen.findByText("Benign", {}, { timeout: 2000 })).toBeInTheDocument();
    expect(calls.at(-1)?.mean_radius).toBe(5);
  });

  it("does not call the API for invalid values, and shows the field error", async () => {
    const calls = mockApi();
    render(<App />);
    await userEvent.click(await screen.findByRole("button", { name: "Malignant sample" }));
    await screen.findByText("Malignant");
    fireEvent.change(screen.getByRole("textbox", { name: /Radius/ }), { target: { value: "abc" } });
    expect(await screen.findByText("Enter a number", {}, { timeout: 2000 })).toBeInTheDocument();
    expect(calls).toHaveLength(1);
    expect(screen.getByText("Fix the marked fields to update")).toBeInTheDocument();
  });

  it("waits for Predict when automatic updates are off", async () => {
    const calls = mockApi();
    render(<App />);
    await userEvent.click(await screen.findByRole("button", { name: "Malignant sample" }));
    await screen.findByText("Malignant");
    await userEvent.click(screen.getByLabelText("Update the prediction as I edit"));
    fireEvent.change(screen.getByRole("textbox", { name: /Radius/ }), { target: { value: "5" } });
    await act(() => new Promise((r) => setTimeout(r, 700)));
    expect(calls).toHaveLength(1);
    expect(screen.getByText("Press Predict to update")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Predict" }));
    expect(await screen.findByText("Benign")).toBeInTheDocument();
  });

  it("maps server validation errors onto the right field", async () => {
    mockApi();
    render(<App />);
    await userEvent.click(await screen.findByRole("button", { name: "Malignant sample" }));
    await screen.findByText("Malignant");
    fireEvent.change(screen.getByRole("textbox", { name: /Radius/ }), { target: { value: "99" } });
    await userEvent.click(screen.getByRole("tab", { name: /Largest three/ }));
    expect(await screen.findByText("Can't be smaller than the average value for this measurement", {}, { timeout: 2000 })).toBeInTheDocument();
  });

  it("fills the form from pasted values and predicts", async () => {
    const calls = mockApi();
    render(<App />);
    await screen.findByRole("button", { name: "Malignant sample" });
    await userEvent.click(screen.getByRole("button", { name: "Paste values" }));
    const box = screen.getByRole("textbox", { name: "Measurements" });
    fireEvent.change(box, { target: { value: "1 2 3" } });
    await userEvent.click(screen.getByRole("button", { name: "Fill form" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Found 3 values");

    fireEvent.change(box, { target: { value: Array(30).fill("4").join(", ") } });
    await userEvent.click(screen.getByRole("button", { name: "Fill form" }));
    expect(await screen.findByText("Benign")).toBeInTheDocument();
    expect(calls[0].worst_fractal_dimension).toBe(4);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("lists every empty field when submitting an empty form", async () => {
    mockApi();
    render(<App />);
    await screen.findByRole("button", { name: "Malignant sample" });
    await userEvent.click(screen.getByRole("button", { name: "Predict" }));
    expect(screen.getByRole("alert")).toHaveTextContent("30 measurements need attention");
    expect(screen.getByRole("tab", { name: /Average/ })).toHaveTextContent("10 to fix");
  });

  it("warns about values outside the training range without blocking", async () => {
    mockApi();
    render(<App />);
    await screen.findByRole("button", { name: "Malignant sample" });
    fireEvent.change(screen.getByRole("textbox", { name: /Radius/ }), { target: { value: "45" } });
    expect(screen.getByText(/Outside the range seen in training/)).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /Average/ })).toHaveTextContent("1 unusual");
  });

  it("explains when the API can't be reached", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new TypeError("Failed to fetch"));
    render(<App />);
    expect(await screen.findByRole("alert")).toHaveTextContent("Can't reach the OncoScan API");
  });
});

describe("ShapChart", () => {
  it("labels each bar with its signed contribution and direction", () => {
    render(<ShapChart contributions={prediction(0.9).explanation.top_contributions} />);
    expect(screen.getByRole("img", { name: "Symmetry (largest three): +1.73, towards malignant" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Texture (largest three): −0.76, towards benign" })).toBeInTheDocument();
  });
});

