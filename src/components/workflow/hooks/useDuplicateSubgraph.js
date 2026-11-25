import { useReactFlow } from "reactflow";

const generateId = (prefix = "node") => {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
};

export function useDuplicateSubgraph() {
  const {
    getNodes,
    getEdges,
    setNodes,
    setEdges,
  } = useReactFlow();

  const duplicateFromNode = (startNodeId) => {
    try {
      if (!startNodeId) return;

      const nodes = getNodes() || [];
      const edges = getEdges() || [];

      const rootNode = nodes.find((n) => n && n.id === startNodeId);
      if (!rootNode) return;

      const visited = new Set();
      const nodeMap = {}; // oldId → newId
      const nodesToClone = [];
      const edgesToClone = [];

      // 1️⃣ Safe DFS traversal of downstream nodes
      const dfs = (nodeId) => {
        if (!nodeId || visited.has(nodeId)) return;
        visited.add(nodeId);

        const foundNode = nodes.find((n) => n && n.id === nodeId);
        if (foundNode) {
          nodesToClone.push(foundNode);
        }

        edges
          .filter((e) => e && e.source === nodeId && e.target)
          .forEach((e) => {
            edgesToClone.push(e);
            dfs(e.target);
          });
      };

      dfs(startNodeId);

      // Only clone downstream nodes (excluding the root node itself)
      const downstreamNodes = nodesToClone.filter((n) => n && n.id !== startNodeId);
      if (downstreamNodes.length === 0) {
        // If there are no downstream nodes connected, duplicate the single node itself offset
        const newId = generateId(rootNode.type || "node");
        const clonedRoot = {
          ...rootNode,
          id: newId,
          position: {
            x: (rootNode.position?.x || 0) + 40,
            y: (rootNode.position?.y || 0) + 120,
          },
          selected: false,
        };
        setNodes((nds) => [...nds, clonedRoot]);
        return;
      }

      // 2️⃣ Create new nodes with unique IDs and offset positions
      const clonedNodes = downstreamNodes.map((node) => {
        const newId = generateId(node.type || "node");
        nodeMap[node.id] = newId;

        return {
          ...node,
          id: newId,
          position: {
            x: (node.position?.x || 0) + 40,
            y: (node.position?.y || 0) + 120,
          },
          selected: false,
        };
      });

      // 3️⃣ Clone downstream edges where both source and target exist in nodeMap
      const clonedEdges = [];

      edgesToClone
        .filter((e) => e && e.source !== startNodeId)
        .forEach((e) => {
          const newSource = nodeMap[e.source];
          const newTarget = nodeMap[e.target];
          if (newSource && newTarget) {
            clonedEdges.push({
              ...e,
              id: generateId("edge"),
              source: newSource,
              target: newTarget,
            });
          }
        });

      // 4️⃣ Connect root → cloned entry nodes
      edges
        .filter((e) => e && e.source === startNodeId)
        .forEach((e) => {
          const newTarget = nodeMap[e.target];
          if (newTarget) {
            clonedEdges.push({
              ...e,
              id: generateId("edge"),
              source: startNodeId,
              target: newTarget,
              sourceHandle: e.sourceHandle,
              targetHandle: e.targetHandle,
            });
          }
        });

      // 5️⃣ Update state safely
      setNodes((nds) => [...nds, ...clonedNodes]);
      setEdges((eds) => [...eds, ...clonedEdges]);
    } catch (err) {
      console.error("[DUPLICATE SUBGRAPH ERROR]", err);
    }
  };

  return { duplicateFromNode };
}
