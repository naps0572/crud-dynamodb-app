import test from "node:test";
import assert from "node:assert/strict";
import { parseJson, validateItem } from "../src/validation.js";

test("valida un producto completo", () => {
  const item = validateItem({
    name: "Laptop",
    category: "Tecnologia",
    description: "Equipo para laboratorio",
    price: "3500.455",
    stock: 4
  });

  assert.equal(item.name, "Laptop");
  assert.equal(item.price, 3500.45);
  assert.equal(item.stock, 4);
});

test("rechaza campos obligatorios faltantes", () => {
  assert.throws(
    () => validateItem({ price: -1, stock: 2 }),
    /nombre es obligatorio/
  );
});

test("permite actualizaciones parciales", () => {
  const item = validateItem({ stock: 8 }, { partial: true });
  assert.deepEqual(item, { stock: 8 });
});

test("parseJson reporta JSON invalido", () => {
  assert.throws(() => parseJson("{mal"), /JSON valido/);
});
