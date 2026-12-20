import { describe, expect, it } from "vitest";
import { ALL_FEATURES } from "../features";
import { parseMeasurements, rangeWarning, short, typicalRange, validate } from "../measurements";
import { RANGES } from "../ranges";

const ROW = "13.54 14.36 87.46 566.3 0.09779 0.08129 0.06664 0.04781 0.1885 0.05766 0.2699 0.7886 2.058 23.56 0.008462 0.0146 0.02387 0.01315 0.0198 0.0023 15.11 19.26 99.7 711.2 0.144 0.1773 0.239 0.1288 0.2977 0.07259";

describe("ranges", () => {
  it("has a range for every feature the API expects", () => {
    expect(Object.keys(RANGES).sort()).toEqual([...ALL_FEATURES].sort());
  });

  it("formats typical ranges and warns outside training data", () => {
    expect(typicalRange("mean_radius")).toBe("9.53–20.6");
    expect(rangeWarning("mean_radius", "12")).toBeNull();
    expect(rangeWarning("mean_radius", "45")).toMatch(/Outside the range seen in training \(6.98–28.1\)/);
    expect(rangeWarning("mean_radius", "")).toBeNull();
    expect(rangeWarning("mean_radius", "abc")).toBeNull();
  });

  it("shortens numbers for hints", () => {
    expect(short(2501)).toBe("2501");
    expect(short(0.07613)).toBe("0.0761");
    expect(short(12.456)).toBe("12.5");
    expect(short(0)).toBe("0");
  });
});

describe("validate", () => {
  it("reports missing, non-numeric and negative values", () => {
    const values = Object.fromEntries(ALL_FEATURES.map((f) => [f, "1"]));
    values.mean_radius = "";
    values.mean_texture = "x";
    values.mean_area = "-3";
    const { errors, patient } = validate(values);
    expect(errors).toEqual({ mean_radius: "Required", mean_texture: "Enter a number", mean_area: "Can't be negative" });
    expect(Object.keys(patient)).toHaveLength(27);
  });
});

describe("parseMeasurements", () => {
  it("reads 30 numbers in dataset order with any separator", () => {
    const r = parseMeasurements(ROW.replace(/ /g, ",\t"));
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.values.mean_radius).toBe("13.54");
      expect(r.values.radius_error).toBe("0.2699");
      expect(r.values.worst_fractal_dimension).toBe("0.07259");
    }
  });

  it("reads a JSON object keyed by feature name", () => {
    const obj = Object.fromEntries(ALL_FEATURES.map((f, i) => [f, i + 1]));
    const r = parseMeasurements(JSON.stringify(obj));
    expect(r.ok && r.values.worst_symmetry).toBe("29");
  });

  it("explains what is wrong", () => {
    expect(parseMeasurements("")).toMatchObject({ ok: false, error: expect.stringMatching(/Paste 30 numbers/) });
    expect(parseMeasurements("1 2 3")).toMatchObject({ ok: false, error: expect.stringMatching(/Found 3 values/) });
    expect(parseMeasurements(ROW.replace("0.1885", "abc"))).toMatchObject({ ok: false, error: expect.stringMatching(/Value 9 \("abc"\)/) });
    expect(parseMeasurements("{bad json")).toMatchObject({ ok: false, error: expect.stringMatching(/couldn't be read/) });
    expect(parseMeasurements('{"mean_radius": 1}')).toMatchObject({ ok: false, error: expect.stringMatching(/Missing 29 measurements/) });
  });
});
