import {render} from "@heroui/testing/browser";
import {isDocumentScrollLocked} from "@heroui/testing/helpers";
import {page, userEvent} from "vitest/browser";

import {ComboBox} from "@/components/combo-box";
import {Input} from "@/components/input";
import {Label} from "@/components/label";
import {ListBox} from "@/components/list-box";

const items = Array.from({length: 60}, (_, index) => ({
  id: `item-${index + 1}`,
  name: `Item ${index + 1}`,
}));

const waitForFocusFrame = () =>
  new Promise<void>((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
  });

const LongComboBox = ({defaultSelectedKey}: {defaultSelectedKey?: string}) => (
  <div style={{height: 2400, paddingTop: 1200}}>
    <ComboBox className="w-[256px]" data-testid="combo-box" defaultSelectedKey={defaultSelectedKey}>
      <Label>Item</Label>
      <ComboBox.InputGroup>
        <Input placeholder="Search items..." />
        <ComboBox.Trigger aria-label="Toggle options" />
      </ComboBox.InputGroup>
      <ComboBox.Popover style={{maxHeight: 180}}>
        <ListBox>
          {items.map((item) => (
            <ListBox.Item key={item.id} id={item.id} textValue={item.name}>
              {item.name}
              <ListBox.ItemIndicator />
            </ListBox.Item>
          ))}
        </ListBox>
      </ComboBox.Popover>
    </ComboBox>
  </div>
);

const placeComboBoxInConstrainedViewport = () => {
  page.getByTestId("combo-box").element().scrollIntoView({block: "end"});
};

const openWithTrigger = async () => {
  await page.getByRole("button", {name: "Toggle options"}).click();
  await expect.element(page.getByRole("listbox")).toBeInTheDocument();
};

describe("ComboBox (browser)", () => {
  beforeEach(() => {
    window.scrollTo(0, 0);
  });

  it("keeps the listbox open and the document still when reopening a distant selection", async () => {
    await render(<LongComboBox />);
    placeComboBoxInConstrainedViewport();

    await openWithTrigger();
    await page.getByRole("option", {name: "Item 50"}).click();
    await expect.element(page.getByRole("listbox")).not.toBeInTheDocument();

    placeComboBoxInConstrainedViewport();
    const scrollY = window.scrollY;

    await openWithTrigger();
    await waitForFocusFrame();

    await expect.element(page.getByRole("listbox")).toBeInTheDocument();
    expect(window.scrollY).toBe(scrollY);
  });

  it("scrolls an initial distant selection inside the listbox without moving the document", async () => {
    await render(<LongComboBox defaultSelectedKey="item-50" />);
    placeComboBoxInConstrainedViewport();
    const scrollY = window.scrollY;

    await openWithTrigger();
    await waitForFocusFrame();

    const option = page.getByRole("option", {name: "Item 50"}).element();
    const popover = option.closest<HTMLElement>('[data-slot="combo-box-popover"]');

    expect(popover).not.toBeNull();
    expect(popover!.scrollTop).toBeGreaterThan(0);
    expect(option.getBoundingClientRect().top).toBeGreaterThanOrEqual(
      popover!.getBoundingClientRect().top,
    );
    expect(option.getBoundingClientRect().bottom).toBeLessThanOrEqual(
      popover!.getBoundingClientRect().bottom,
    );
    expect(window.scrollY).toBe(scrollY);
    await expect.element(page.getByRole("listbox")).toBeInTheDocument();
  });

  it("restores pre-existing overflow after Escape and can be reopened", async () => {
    const previousOverflow = document.documentElement.style.overflow;

    document.documentElement.style.overflow = "scroll";

    try {
      await render(<LongComboBox defaultSelectedKey="item-50" />);
      placeComboBoxInConstrainedViewport();

      await openWithTrigger();
      expect(isDocumentScrollLocked()).toBe(true);

      await userEvent.keyboard("{Escape}");

      await expect.element(page.getByRole("listbox")).not.toBeInTheDocument();
      expect(isDocumentScrollLocked()).toBe(false);
      expect(document.documentElement.style.overflow).toBe("scroll");

      await openWithTrigger();
      await expect.element(page.getByRole("listbox")).toBeInTheDocument();
    } finally {
      document.documentElement.style.overflow = previousOverflow;
    }
  });

  it("preserves option roles, input focus, and explicit dismissal without a selection", async () => {
    await render(<LongComboBox />);
    placeComboBoxInConstrainedViewport();

    const input = page.getByRole("combobox", {name: "Item"});

    await input.click();

    await expect.element(page.getByRole("listbox")).toBeInTheDocument();
    await expect.element(page.getByRole("option", {name: "Item 1"})).toBeInTheDocument();
    await expect.element(page.getByRole("option", {name: "Item 60"})).toBeInTheDocument();
    await expect.element(input).toHaveFocus();

    await userEvent.keyboard("{Escape}");

    await expect.element(page.getByRole("listbox")).not.toBeInTheDocument();
    await expect.element(input).toHaveFocus();
  });
});
