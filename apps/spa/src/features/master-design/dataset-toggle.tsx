import { datasetModes } from "./dataset-modes";
import { datasetLabels } from "./datasets";
import { useDatasetMode } from "./use-catalog-data";

export const DatasetToggle = () => {
  const [mode, setMode] = useDatasetMode();

  return (
    <fieldset className="fixed bottom-4 left-1/2 z-50 flex -translate-x-1/2 gap-0.5 rounded-full bg-neutral-200 p-1 font-sans text-xs text-neutral-700 shadow-sm">
      <legend className="sr-only">Catalog data</legend>
      {datasetModes.map((item) => (
        <label
          className="cursor-pointer rounded-full px-3 py-1 whitespace-nowrap hover:text-neutral-900 has-checked:bg-white has-checked:text-neutral-900 has-checked:shadow-sm has-focus-visible:ring-2 has-focus-visible:ring-neutral-400"
          key={item}
        >
          <input
            checked={mode === item}
            className="sr-only"
            name="catalog-data"
            onChange={() => {
              setMode(item);
            }}
            type="radio"
            value={item}
          />
          {datasetLabels[item]}
        </label>
      ))}
    </fieldset>
  );
};
