import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { useFarm } from "../context/FarmContext";
import InventoryManager from "./InventoryManager";

jest.mock("../context/FarmContext", () => ({
  useFarm: jest.fn(),
}));

const request = jest.fn();
const refresh = jest.fn();

beforeEach(() => {
  request.mockReset().mockResolvedValue({});
  refresh.mockReset().mockResolvedValue();
  useFarm.mockReturnValue({
    inventory: [{
      id: 7,
      name: "Dairy meal",
      category: "feed",
      quantity: 5,
      unit: "kg",
      reorder_level: 1,
      unit_cost: 20,
      low_stock: false,
    }],
    request,
    refresh,
  });
});

test("updates stock in the in-app dialog", async () => {
  render(<InventoryManager />);

  fireEvent.click(screen.getByRole("button", { name: "Update stock" }));
  const dialog = screen.getByRole("dialog", { name: "Update stock" });
  const quantity = within(dialog).getByLabelText("Quantity (kg)");
  expect(quantity).toHaveValue(5);

  fireEvent.change(quantity, { target: { value: "7.5" } });
  fireEvent.click(within(dialog).getByRole("button", { name: "Save stock" }));

  await waitFor(() => {
    expect(request).toHaveBeenCalledWith("/inventory/7", {
      method: "PUT",
      body: { quantity: 7.5 },
    });
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
  expect(screen.getByRole("alert")).toHaveTextContent("Stock updated.");
});
