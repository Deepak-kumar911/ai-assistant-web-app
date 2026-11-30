import ReactFlow, {
  addEdge,
  applyNodeChanges,
  applyEdgeChanges,
  Background,
  MarkerType,
} from "reactflow";
import "reactflow/dist/style.css";
import { useCallback, forwardRef, useImperativeHandle } from "react";
import { nodeTypes } from "../types/nodeTypes";
import { getLayoutedElements } from "../hooks/flowLayout";
import "../../../styles/reactflow-nodes.css";

const snapGrid = [20, 20];
const defaultViewport = { x: 0, y: 0, zoom: 1 };

const FlowCanvas = forwardRef(function FlowCanvas(
  { nodes = [], edges = [], onNodesChange, onEdgesChange, isLocked = false },
  ref
) {
  // Expose autoLayout method to parent header menu
  useImperativeHandle(ref, () => ({
    autoLayout: (dir = "LR") => {
      if (!nodes || nodes.length === 0) return;
      const { nodes: layoutedNodes, edges: layoutedEdges } = getLayoutedElements(
        nodes,
        edges,
        dir
      );

      const updatedNodes = layoutedNodes.map((n) => ({
        ...n,
        data: {
          ...n.data,
          layoutDirection: dir,
        },
      }));

      if (onNodesChange) onNodesChange(updatedNodes);
      if (onEdgesChange) onEdgesChange(layoutedEdges);
    },
  }));

  // Handle node changes from React Flow (drag, dimensions, select)
  const handleNodesChange = useCallback(
    (changes) => {
      if (onNodesChange) {
        onNodesChange((currentNodes) => applyNodeChanges(changes, currentNodes || []));
      }
    },
    [onNodesChange]
  );

  // Handle edge changes from React Flow (select, remove)
  const handleEdgesChange = useCallback(
    (changes) => {
      if (onEdgesChange) {
        onEdgesChange((currentEdges) => applyEdgeChanges(changes, currentEdges || []));
      }
    },
    [onEdgesChange]
  );

  // Connection logic
  const onConnect = useCallback(
    (params) => {
      if (onEdgesChange) {
        onEdgesChange((currentEdges) => {
          const eds = Array.isArray(currentEdges) ? currentEdges : [];
          const exists = eds.some(
            (e) =>
              e.source === params.source &&
              e.sourceHandle === params.sourceHandle &&
              e.target === params.target &&
              e.targetHandle === params.targetHandle
          );

          if (exists) return eds;

          return addEdge(
            {
              ...params,
              animated: true,
              style: { stroke: "#06B6D4", strokeWidth: 2 },
              markerEnd: {
                type: MarkerType.ArrowClosed,
                color: "#06B6D4",
              },
            },
            eds
          );
        });
      }
    },
    [onEdgesChange]
  );

  const isValidConnection = (c) => {
    if (c.source === c.target) return false;
    return true;
  };

  return (
    <div className="flow-canvas w-full h-full relative">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodesChange={isLocked ? undefined : handleNodesChange}
        onEdgesChange={isLocked ? undefined : handleEdgesChange}
        onConnect={isLocked ? undefined : onConnect}
        isValidConnection={isValidConnection}
        nodesDraggable={!isLocked}
        nodesConnectable={!isLocked}
        elementsSelectable={!isLocked}
        panOnDrag={!isLocked}
        zoomOnScroll={!isLocked}
        zoomOnPinch={!isLocked}
        panOnScroll={!isLocked}
        fitView
        fitViewOptions={{ padding: 0.2 }}
        snapToGrid
        snapGrid={snapGrid}
        defaultViewport={defaultViewport}
        proOptions={{ hideAttribution: true }}
      >
        {/* Only nodes are displayed: removed zoom in/out/focus/lock panel controls as requested */}
        <Background color="#334155" gap={24} size={1} />
      </ReactFlow>
    </div>
  );
});

export default FlowCanvas;
