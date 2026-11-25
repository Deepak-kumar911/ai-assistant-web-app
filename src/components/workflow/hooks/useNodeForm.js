import { useReactFlow } from "reactflow";

export function useNodeForm(nodeId) {
  const { setNodes } = useReactFlow();

  const updateField = (field, value) => {
    setNodes((nds) =>
      nds.map((n) => {
        if (n.id === nodeId) {
          if (n.data) {
            n.data[field] = value;
          }
          return {
            ...n,
            data: {
              ...n.data,
              [field]: value,
            },
          };
        }
        return n;
      })
    );
  };

  const updateFields = (fields) => {
    if (!fields || typeof fields !== "object") return;
    setNodes((nds) =>
      nds.map((n) => {
        if (n.id === nodeId) {
          if (n.data) {
            Object.assign(n.data, fields);
          }
          return {
            ...n,
            data: {
              ...n.data,
              ...fields,
            },
          };
        }
        return n;
      })
    );
  };

  return { updateField, updateFields };
}
