import { getFormBooleanValue, getFormValue } from "@/lib/forms";

describe("form value readers", () => {
  it("returns strings and falls back for missing or non-string entries", () => {
    const formData = new FormData();
    formData.set("name", "Trip");
    formData.append("attachment", new File(["contents"], "attachment.txt"));

    expect(getFormValue(formData, "name")).toBe("Trip");
    expect(getFormValue(formData, "missing")).toBe("");
    expect(getFormValue(formData, "attachment")).toBe("");
  });

  it("reads checkbox values as booleans", () => {
    const formData = new FormData();
    formData.set("enabled", "on");
    formData.set("disabled", "off");

    expect(getFormBooleanValue(formData, "enabled")).toBe(true);
    expect(getFormBooleanValue(formData, "disabled")).toBe(false);
    expect(getFormBooleanValue(formData, "missing")).toBe(false);
  });
});
