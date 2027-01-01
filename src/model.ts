export const statuses = ["Open", "In progress", "In review", "Resolved"],
  levels = ["Critical", "High", "Medium", "Low"],
  roles = ["Admin", "Tester", "Developer"],
  results = ["Untested", "Passed", "Failed", "Blocked"];
export type Bug = {
  id: number;
  title: string;
  description: string;
  steps: string;
  expected: string;
  actual: string;
  severity: string;
  priority: string;
  owner: string;
  status: string;
  created: number;
  closed: number;
  file: string;
  history: string[];
};
export type Case = {
  title: string;
  steps: string;
  expected: string;
  result: string;
};
export type Suite = { name: string; cases: Case[] };
export type Data = { bugs: Bug[]; suites: Suite[] };
export const blank = {
  title: "",
  description: "",
  steps: "",
  expected: "",
  actual: "",
  severity: "Medium",
  priority: "P2",
  owner: "Unassigned",
  status: "Open",
  created: 0,
  closed: 0,
  file: "",
  history: [],
  id: 0,
} as Bug;
export function sample(): Data {
  const titles = [
    "Checkout freezes after payment",
    "Password reset link expires early",
    "Search filters reset on refresh",
    "Avatar upload fails on mobile",
    "Incorrect tax in order summary",
    "Duplicate order notification",
    "Dark mode hides tooltips",
    "Cart count out of sync",
    "CSV download missing headers",
    "Login redirects to blank page",
    "Date picker shifts by one day",
    "Profile changes fail to save",
    "Missing invoice number",
    "Invalid coupon accepted",
    "Session timeout warning missing",
    "Billing address truncated",
    "Wishlist shows stale prices",
    "Menu overlaps page title",
    "Product image flickers",
    "Back button clears form",
    "Email validation inconsistent",
    "Receipt shows wrong currency",
    "Sort order reversed",
    "Pagination skips results",
  ];
  return {
    bugs: titles.map((title, i) => {
      const created =
        Date.now() -
        [
          0, 1, 1, 2, 3, 3, 4, 6, 6, 7, 7, 7, 8, 9, 9, 10, 10, 10, 11, 12, 12,
          12, 13, 13,
        ][i] *
          86400000;
      const closed = i > 8 && i % 4 ? created + ((i % 6) + 1) * 36000000 : 0;
      return {
        ...blank,
        id: 124 - i,
        title,
        description: title,
        created,
        closed,
        status: closed ? "Resolved" : statuses[i % 3],
        severity: levels[[0, 1, 2, 2, 1, 3, 2, 1, 3, 2, 1, 2][i % 12]],
        priority: "P" + (i % 4),
        owner: ["Ava Shah", "Sam Lee", "Mia Chen", "Unassigned"][i % 4],
        history: ["Demo ticket created"],
      };
    }),
    suites: ["Checkout", "Account access", "Catalog"].map((name, i) => ({
      name,
      cases: [
        "Complete the main flow",
        "Submit invalid input",
        "Cancel and retry",
        "Refresh the page",
      ].map((title, j) => ({
        title,
        steps: name + " — " + title,
        expected: [
          "Changes are saved once",
          "Validation feedback appears",
          "Retry succeeds",
          "Saved state persists",
        ][j],
        result: j < 2 ? "Passed" : j === 2 && i === 0 ? "Failed" : "Untested",
      })),
    })),
  };
}
