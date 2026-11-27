import { act } from "react";
import { render, screen, within } from "@testing-library/react";
import { useFarm } from "../context/FarmContext";
import { today } from "../components/FarmCommon";
import Feeds from "./feeds";

jest.mock("../context/FarmContext", () => ({
  useFarm: jest.fn(),
}));

const animals = [
  { id: 1, name: "Molly", tagnumber: "COW-1" },
  { id: 2, name: "Teddy", tagnumber: "SHEEP-1" },
];
const request = jest.fn();

beforeEach(() => {
  request.mockReset().mockImplementation(() => new Promise((resolve) => {
    setTimeout(() => resolve([
      {
        id: 10,
        animal_id: 1,
        record_date: today(),
        feed_type: "Dairy meal",
        quantity_kg: 2.5,
        notes: null,
      },
    ]), 0);
  }));
  useFarm.mockReturnValue({ animals, request });
});

test("shows daily consumption for every animal, including animals with no record", async () => {
  await act(async () => {
    render(<Feeds />);
    await new Promise((resolve) => setTimeout(resolve, 0));
  });

  await screen.findByText("Dairy meal");
  const summary = screen.getByRole("heading", { name: /daily consumption by animal/i }).closest("section");
  const mollyRow = within(summary).getByRole("row", { name: /Molly \(COW-1\)/i });
  const teddyRow = within(summary).getByRole("row", { name: /Teddy \(SHEEP-1\)/i });

  expect(within(mollyRow).getByText("2.500")).toBeInTheDocument();
  expect(within(mollyRow).getByText("1")).toBeInTheDocument();
  expect(within(teddyRow).getByText("0.000")).toBeInTheDocument();
  expect(within(teddyRow).getByText("0")).toBeInTheDocument();
});
