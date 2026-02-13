import React, { useState, useEffect, useCallback } from 'react';
import {
  ReactFlow,
  useNodesState,
  useEdgesState,
  addEdge,
  Controls,
  Background,
  Panel,
  Handle,
  Position,
  BezierEdge,
  useReactFlow,
  ReactFlowProvider,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { getUserId } from '../../utils/api';
import { getSessionUser } from '../../utils/supabaseAuth';
import { upsertGraph, fetchGraph, createSavedPath as supaCreateSavedPath, listSavedPaths as supaListSavedPaths, getSavedPath as supaGetSavedPath, deleteSavedPath as supaDeleteSavedPath } from '../../utils/supabaseGoals';

// Custom edge type for curved connections
const CustomBezierEdge = (props) => {
  const { 
    sourceX, 
    sourceY, 
    targetX, 
    targetY, 
    sourcePosition, 
    targetPosition, 
    style, 
    markerEnd,
    source,
    target,
    id
  } = props;
  
  // Validate that we have all required props
  if (!sourceX && sourceX !== 0 || !sourceY && sourceY !== 0 || 
      !targetX && targetX !== 0 || !targetY && targetY !== 0) {
    console.warn('CustomBezierEdge: Missing required coordinates', props);
    return null;
  }

  // Calculate direction vector to ensure correct arrow orientation
  const deltaX = targetX - sourceX;
  const deltaY = targetY - sourceY;
  const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
  
  // Ensure we have valid coordinates
  if (distance === 0) return null;
  
  // Calculate control points for smooth curves
  const curvature = 0.6;
  const offset = distance * curvature;
  
  let sourceControlX = sourceX;
  let sourceControlY = sourceY;
  let targetControlX = targetX;
  let targetControlY = targetY;
  
  // No gap needed as React Flow handles node boundaries
  let startX = sourceX;
  let startY = sourceY;
  let endX = targetX;
  let endY = targetY;
  
  // Adjust control points based on source position
  switch (sourcePosition) {
    case Position.Top:
      sourceControlY -= offset;
      break;
    case Position.Bottom:
      sourceControlY += offset;
      break;
    case Position.Left:
      sourceControlX -= offset;
      break;
    case Position.Right:
      sourceControlX += offset;
      break;
    default:
      // Auto-detect direction if position is not specified
      if (Math.abs(deltaX) > Math.abs(deltaY)) {
        sourceControlX += deltaX > 0 ? offset : -offset;
      } else {
        sourceControlY += deltaY > 0 ? offset : -offset;
      }
  }
  
  // Adjust control points based on target position
  switch (targetPosition) {
    case Position.Top:
      targetControlY -= offset;
      break;
    case Position.Bottom:
      targetControlY += offset;
      break;
    case Position.Left:
      targetControlX -= offset;
      break;
    case Position.Right:
      targetControlX += offset;
      break;
    default:
      // Auto-detect direction if position is not specified
      if (Math.abs(deltaX) > Math.abs(deltaY)) {
        targetControlX += deltaX > 0 ? -offset : offset;
      } else {
        targetControlY += deltaY > 0 ? -offset : offset;
      }
  }
  
  // Create the path from source TO target (startX,startY -> endX,endY)
  // The arrow will point towards endX,endY (the target)
  const path = `M${startX},${startY} C${sourceControlX},${sourceControlY} ${targetControlX},${targetControlY} ${endX},${endY}`;
  
  // Create unique marker ID
  const markerId = `arrow-${id || `${source}-${target}`}`;
  
  return (
    <g>
      <defs>
        <marker
          id={markerId}
          markerWidth="8"
          markerHeight="8"
          refX="6"
          refY="3"
          orient="auto"
          markerUnits="strokeWidth"
        >
          <path
            d="M0,0 L0,6 L6,3 z"
            fill={style?.stroke || '#9ca3af'}
            stroke="none"
          />
        </marker>
      </defs>
      <path
        d={path}
        style={{
          ...style,
          fill: 'none',
          strokeWidth: 1,
        }}
        className="react-flow__edge-path"
        markerEnd={`url(#${markerId})`}
      />
    </g>
  );
};

const edgeTypes = {
  custom: CustomBezierEdge,
};

// Custom node types
const GoalNode = ({ data, selected }) => {
  const [isHovered, setIsHovered] = useState(false);
  const nodeColor = data.type === 'main' ? '#3b82f6' : data.type === 'milestone' ? '#10b981' : data.type === 'profile' ? '#f59e0b' : '#6366f1';
  const shadowColor = data.type === 'main' ? 'rgba(59, 130, 246, 0.15)' : data.type === 'milestone' ? 'rgba(16, 185, 129, 0.15)' : data.type === 'profile' ? 'rgba(245, 158, 11, 0.15)' : 'rgba(99, 102, 241, 0.15)';
  const backgroundColor = data.type === 'main' ? '#f8faff' : data.type === 'milestone' ? '#f0fdf9' : data.type === 'profile' ? '#fffbeb' : '#f8faff';

  return (
    <div 
      className={`relative px-3 py-2 bg-white text-xs font-medium transition-all duration-200 ${
        selected ? 'scale-105' : 'hover:scale-102'
      }`}
      style={{
        backgroundColor: backgroundColor,
        borderRadius: '12px',
        minWidth: '120px',
        maxWidth: '160px',
        boxShadow: selected 
          ? `0 8px 25px -5px ${shadowColor}, 0 10px 20px -10px ${shadowColor}`
          : `0 4px 15px -3px ${shadowColor}, 0 6px 10px -5px ${shadowColor}`,
        border: '1px solid #e5e7eb',
      }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Source Handles - for dragging out connections */}
      <Handle
        type="source"
        position={Position.Top}
        id="source-top"
        style={{ 
          width: '8px',
          height: '8px',
          backgroundColor: 'white',
          border: `2px solid ${nodeColor}`,
          borderRadius: '50%',
          top: '-4px',
          opacity: isHovered ? 1 : 0,
          transition: 'opacity 200ms'
        }}
      />
      <Handle
        type="source"
        position={Position.Bottom}
        id="source-bottom"
        style={{ 
          width: '8px',
          height: '8px',
          backgroundColor: 'white',
          border: `2px solid ${nodeColor}`,
          borderRadius: '50%',
          bottom: '-4px',
          opacity: isHovered ? 1 : 0,
          transition: 'opacity 200ms'
        }}
      />
      <Handle
        type="source"
        position={Position.Left}
        id="source-left"
        style={{ 
          width: '8px',
          height: '8px',
          backgroundColor: 'white',
          border: `2px solid ${nodeColor}`,
          borderRadius: '50%',
          left: '-4px',
          opacity: isHovered ? 1 : 0,
          transition: 'opacity 200ms'
        }}
      />
      <Handle
        type="source"
        position={Position.Right}
        id="source-right"
        style={{ 
          width: '8px',
          height: '8px',
          backgroundColor: 'white',
          border: `2px solid ${nodeColor}`,
          borderRadius: '50%',
          right: '-4px',
          opacity: isHovered ? 1 : 0,
          transition: 'opacity 200ms'
        }}
      />

      {/* Target Handles - for receiving connections */}
      <Handle
        type="target"
        position={Position.Top}
        id="target-top"
        style={{ 
          opacity: 0, 
          width: '8px', 
          height: '8px',
          top: '-4px'
        }}
      />
      <Handle
        type="target"
        position={Position.Bottom}
        id="target-bottom"
        style={{ 
          opacity: 0, 
          width: '8px', 
          height: '8px',
          bottom: '-4px'
        }}
      />
      <Handle
        type="target"
        position={Position.Left}
        id="target-left"
        style={{ 
          opacity: 0, 
          width: '8px', 
          height: '8px',
          left: '-4px'
        }}
      />
      <Handle
        type="target"
        position={Position.Right}
        id="target-right"
        style={{ 
          opacity: 0, 
          width: '8px', 
          height: '8px',
          right: '-4px'
        }}
      />

      {/* Node Content */}
            {/* Node Content */}
      <div className="flex flex-col">
        {/* Icon and Type Label - left aligned */}
        <div className="flex items-center space-x-2 mb-2">
          <div className="flex items-center justify-center w-4 h-4">
            {data.type === 'main' && (
              <svg className="w-4 h-4" style={{ color: nodeColor }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 714.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 713.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 710 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 710-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 713.138-3.138z" />
              </svg>
            )}
            {data.type === 'milestone' && (
              <svg className="w-4 h-4" style={{ color: nodeColor }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 21v-4m0 0V5a2 2 0 012-2h6.5l1 1H21l-3 6 3 6h-8.5l-1-1H5a2 2 0 00-2 2zm9-13.5V9" />
              </svg>
            )}
            {data.type === 'profile' && (
              <svg className="w-4 h-4" style={{ color: nodeColor }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 21v-4m0 0V5a2 2 0 012-2h6.5l1 1H21l-3 6 3 6h-8.5l-1-1H5a2 2 0 00-2 2zm9-13.5V9" />
              </svg>
            )}
          </div>
          <span className="text-xs font-medium" style={{ color: nodeColor }}>
            {data.type === 'main' ? 'Goal' : data.type === 'milestone' ? 'Milestone' : data.type === 'profile' ? 'Profile' : 'Achievement'}
          </span>
        </div>
        
        {/* Thin HR */}
        <div className="w-full h-px bg-gray-200 mb-2"></div>
        
        {/* Title - left aligned */}
        <div className="text-left">
          <div className="text-gray-900 font-medium text-xs leading-tight">{data.label}</div>
        </div>
      </div>
    </div>
  );
};

const ActionNode = ({ data, selected }) => {
  const [isHovered, setIsHovered] = useState(false);
  const nodeColor = '#8b5cf6';
  const shadowColor = 'rgba(139, 92, 246, 0.15)';
  const backgroundColor = '#faf8ff';

  return (
    <div 
      className={`relative px-3 py-2 bg-white text-xs font-medium transition-all duration-200 ${
        selected ? 'scale-105' : 'hover:scale-102'
      }`}
      style={{
        backgroundColor: backgroundColor,
        borderRadius: '12px',
        minWidth: '120px',
        maxWidth: '160px',
        boxShadow: selected 
          ? `0 8px 25px -5px ${shadowColor}, 0 10px 20px -10px ${shadowColor}`
          : `0 4px 15px -3px ${shadowColor}, 0 6px 10px -5px ${shadowColor}`,
        border: '1px solid #e5e7eb',
      }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Source Handles - for dragging out connections */}
      <Handle
        type="source"
        position={Position.Top}
        id="source-top"
        style={{ 
          width: '8px',
          height: '8px',
          backgroundColor: 'white',
          border: `2px solid ${nodeColor}`,
          borderRadius: '50%',
          top: '-4px',
          opacity: isHovered ? 1 : 0,
          transition: 'opacity 200ms'
        }}
      />
      <Handle
        type="source"
        position={Position.Bottom}
        id="source-bottom"
        style={{ 
          width: '8px',
          height: '8px',
          backgroundColor: 'white',
          border: `2px solid ${nodeColor}`,
          borderRadius: '50%',
          bottom: '-4px',
          opacity: isHovered ? 1 : 0,
          transition: 'opacity 200ms'
        }}
      />
      <Handle
        type="source"
        position={Position.Left}
        id="source-left"
        style={{ 
          width: '8px',
          height: '8px',
          backgroundColor: 'white',
          border: `2px solid ${nodeColor}`,
          borderRadius: '50%',
          left: '-4px',
          opacity: isHovered ? 1 : 0,
          transition: 'opacity 200ms'
        }}
      />
      <Handle
        type="source"
        position={Position.Right}
        id="source-right"
        style={{ 
          width: '8px',
          height: '8px',
          backgroundColor: 'white',
          border: `2px solid ${nodeColor}`,
          borderRadius: '50%',
          right: '-4px',
          opacity: isHovered ? 1 : 0,
          transition: 'opacity 200ms'
        }}
      />

      {/* Target Handles - for receiving connections */}
      <Handle
        type="target"
        position={Position.Top}
        id="target-top"
        style={{ 
          opacity: 0, 
          width: '8px', 
          height: '8px',
          top: '-4px'
        }}
      />
      <Handle
        type="target"
        position={Position.Bottom}
        id="target-bottom"
        style={{ 
          opacity: 0, 
          width: '8px', 
          height: '8px',
          bottom: '-4px'
        }}
      />
      <Handle
        type="target"
        position={Position.Left}
        id="target-left"
        style={{ 
          opacity: 0, 
          width: '8px', 
          height: '8px',
          left: '-4px'
        }}
      />
      <Handle
        type="target"
        position={Position.Right}
        id="target-right"
        style={{ 
          opacity: 0, 
          width: '8px', 
          height: '8px',
          right: '-4px'
        }}
      />

      {/* Node Content */}
            {/* Node Content */}
      <div className="flex flex-col">
        {/* Icon and Type Label - left aligned */}
        <div className="flex items-center space-x-2 mb-2">
          <div className="flex items-center justify-center w-4 h-4">
            <svg className="w-4 h-4" style={{ color: nodeColor }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
          <span className="text-xs font-medium" style={{ color: nodeColor }}>
            Action
          </span>
        </div>
        
        {/* Thin HR */}
        <div className="w-full h-px bg-gray-200 mb-2"></div>
        
        {/* Title - left aligned */}
        <div className="text-left">
          <div className="text-gray-900 font-medium text-xs leading-tight">{data.label}</div>
        </div>
      </div>
    </div>
  );
};

const nodeTypes = {
  goal: GoalNode,
  action: ActionNode,
};

// Suggested career path templates (ordered steps)
const PATH_TEMPLATES = {
  'Software Engineer': [
    { label: 'Become Software Engineer', kind: 'main' },
    { label: 'Learn HTML & CSS', kind: 'milestone' },
    { label: 'Learn JavaScript', kind: 'milestone' },
    { label: 'Build JS Projects', kind: 'action' },
    { label: 'Learn React', kind: 'milestone' },
    { label: 'Learn Node.js', kind: 'milestone' },
    { label: 'Build Full‑stack App', kind: 'action' },
    { label: 'Data Structures & Algorithms', kind: 'milestone' },
    { label: 'Apply for Internships', kind: 'action' },
  ],
  'Medical Doctor': [
    { label: 'Become Medical Doctor', kind: 'main' },
    { label: 'Pre‑med Coursework', kind: 'milestone' },
    { label: 'Volunteer/Clinical Exposure', kind: 'action' },
    { label: 'MCAT Preparation', kind: 'milestone' },
    { label: 'Apply to Medical School', kind: 'action' },
    { label: 'Med School Years 1‑2', kind: 'milestone' },
    { label: 'USMLE Step Exams', kind: 'action' },
    { label: 'Clinical Rotations', kind: 'milestone' },
    { label: 'Residency Match', kind: 'action' },
  ],
};

// Build positioned nodes and edges for a given template
function buildTemplateGraph(templateSteps) {
  const horizontalGap = 220;
  const verticalGap = 120;
  const startX = 120;
  const startY = 120;

  const nodes = [];
  const edges = [];

  // place nodes in a serpentine layout to fit in view nicely
  templateSteps.forEach((step, index) => {
    const row = Math.floor(index / 4);
    const colInRow = index % 4;
    const isEvenRow = row % 2 === 0;
    const col = isEvenRow ? colInRow : 3 - colInRow;

    const nodeId = `tpl-${Date.now()}-${index}`;
    nodes.push({
      id: nodeId,
      type: step.kind === 'action' ? 'action' : 'goal',
      position: { x: startX + col * horizontalGap, y: startY + row * verticalGap },
      data: {
        label: step.label,
        description: '',
        type: step.kind, // 'main' | 'milestone' | 'action'
      },
    });

    if (index > 0) {
      const prevId = nodes[index - 1].id;
      const edgeId = `edge-${Date.now()}-${index}`;
      // color based on source node kind
      const sourceKind = nodes[index - 1].data.type;
      const edgeColor = sourceKind === 'main' ? '#3b82f6' : sourceKind === 'milestone' ? '#10b981' : '#8b5cf6';
      edges.push({
        id: edgeId,
        source: prevId,
        target: nodeId,
        type: 'custom',
        style: { stroke: edgeColor, strokeWidth: 1 },
        animated: false,
        markerEnd: { type: 'arrowclosed', color: edgeColor },
      });
    }
  });

  return { nodes, edges };
}

// Saved paths helpers (per user)
function getSavedPathsKey() {
  const userId = getUserId();
  return userId ? `goal_saved_paths_${userId}` : null;
}

function readSavedPaths() {
  try {
    const key = getSavedPathsKey();
    if (!key) return [];
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
}

function writeSavedPaths(list) {
  try {
    const key = getSavedPathsKey();
    if (!key) return;
    localStorage.setItem(key, JSON.stringify(list));
  } catch (e) {}
}

// Initial nodes and edges
const getPersonalizedInitialNodes = () => {
  try {
    const userData = JSON.parse(localStorage.getItem('userData') || '{}');
    const firstName = userData.firstName || userData.name?.split(' ')[0] || 'My';
    
    return [
      {
        id: 'profile-1',
        type: 'goal',
        position: { x: 250, y: 100 },
        data: { 
          label: `${firstName}'s Profile`, 
          description: 'Personal information and goals overview', 
          type: 'profile',
          userInfo: {
            firstName: firstName,
            email: userData.email || '',
            joinDate: userData.joinDate || new Date().toLocaleDateString(),
            goals: userData.goals || 0,
            achievements: userData.achievements || 0
          }
        },
      },
    ];
  } catch (error) {
    return [
      {
        id: 'profile-1',
        type: 'goal',
        position: { x: 250, y: 100 },
        data: { 
          label: 'My Profile', 
          description: 'Personal information and goals overview', 
          type: 'profile',
          userInfo: {
            firstName: 'User',
            email: '',
            joinDate: new Date().toLocaleDateString(),
            goals: 0,
            achievements: 0
          }
        },
      },
    ];
  }
};

const initialNodes = getPersonalizedInitialNodes();

const initialEdges = [];

const MyGoal = () => {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);
  const [selectedNodeType, setSelectedNodeType] = useState('goal');
  const [showNodePanel, setShowNodePanel] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [editingNode, setEditingNode] = useState(null);
  const [nodeForm, setNodeForm] = useState({ label: '', description: '', type: 'goal' });
  const [isLeftPanelVisible, setIsLeftPanelVisible] = useState(true);
  const [activeTab, setActiveTab] = useState('details');
  const { screenToFlowPosition, setViewport, getViewport } = useReactFlow();
  const [savedPaths, setSavedPaths] = useState(() => readSavedPaths());
  const [saveName, setSaveName] = useState('');

  const applyPathTemplate = useCallback((templateName) => {
    const steps = PATH_TEMPLATES[templateName];
    if (!steps) return;
    const { nodes: tplNodes, edges: tplEdges } = buildTemplateGraph(steps);
    setNodes(tplNodes);
    setEdges(tplEdges);
    // Center the view roughly around first node
    setTimeout(() => {
      const current = getViewport();
      setViewport({ x: current.x, y: current.y, zoom: 0.85 });
    }, 50);
  }, [setNodes, setEdges, setViewport, getViewport]);

  // Auto zoom out 15% when component loads
  useEffect(() => {
    const timer = setTimeout(() => {
      const currentViewport = getViewport();
      setViewport({
        x: currentViewport.x,
        y: currentViewport.y,
        zoom: 0.85 // 85% zoom (15% zoomed out)
      });
    }, 100); // Small delay to ensure React Flow is fully initialized

    return () => clearTimeout(timer);
  }, [setViewport, getViewport]);

  // Try to fetch persisted graph from Supabase when user session exists
  useEffect(() => {
    (async () => {
      try {
        const supaUser = await getSessionUser();
        if (supaUser?.id) {
          const g = await fetchGraph(supaUser.id);
          if (g?.nodes?.length || g?.edges?.length) {
            setNodes(g.nodes || []);
            setEdges(g.edges || []);
          }
          const saved = await supaListSavedPaths(supaUser.id);
          // Merge Supabase saved paths with local ones (local first)
          const local = readSavedPaths();
          // Map supabase entries to local-like structure
          const converted = (saved || []).map((p) => ({ id: p.id, name: p.name, createdAt: new Date(p.created_at).getTime() }));
          setSavedPaths([...local, ...converted]);
        }
      } catch (e) {}
    })();
  }, [setNodes, setEdges]);

  const closeModal = () => {
    setIsClosing(true);
    setTimeout(() => {
      setShowNodePanel(false);
      setIsClosing(false);
    }, 300); // Match animation duration
  };

  const onDragStart = (event, nodeType) => {
    event.dataTransfer.setData('application/reactflow', nodeType);
    event.dataTransfer.effectAllowed = 'move';
  };

  const onDragOver = useCallback((event) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  const onDrop = useCallback(
    (event) => {
      event.preventDefault();

      const nodeType = event.dataTransfer.getData('application/reactflow');
      if (!nodeType) return;

      const position = screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      });

      const newNode = {
        id: `${Date.now()}`,
        type: nodeType,
        position,
        data: {
          label: nodeType === 'goal' ? 'New Goal' : 'New Action',
          description: '',
          type: nodeType === 'goal' ? 'milestone' : 'action',
        },
      };

      setNodes((nds) => nds.concat(newNode));
    },
    [screenToFlowPosition, setNodes]
  );  const loadDiagram = () => {
    try {
      const userId = getUserId();
      if (!userId) return;

      const savedNodes = localStorage.getItem(`goal_nodes_${userId}`);
      const savedEdges = localStorage.getItem(`goal_edges_${userId}`);

      if (savedNodes) {
        setNodes(JSON.parse(savedNodes));
      }
      if (savedEdges) {
        setEdges(JSON.parse(savedEdges));
      }
    } catch (error) {
      console.error('Error loading diagram:', error);
    }
  };

  const saveDiagram = useCallback(() => {
    try {
      const userId = getUserId();
      if (!userId) return;

      localStorage.setItem(`goal_nodes_${userId}`, JSON.stringify(nodes));
      localStorage.setItem(`goal_edges_${userId}`, JSON.stringify(edges));
    } catch (error) {
      console.error('Error saving diagram:', error);
    }
    // Also persist to Supabase if logged in
    (async () => {
      try {
        const supaUser = await getSessionUser();
        if (supaUser?.id) {
          await upsertGraph(supaUser.id, nodes, edges);
        }
      } catch (e) {}
    })();
  }, [nodes, edges]);

  // Auto-save when nodes or edges change
  useEffect(() => {
    const timeout = setTimeout(saveDiagram, 1000);
    return () => clearTimeout(timeout);
  }, [nodes, edges, saveDiagram]);

  // Keep saved paths state in sync with localStorage changes from this component
  useEffect(() => {
    setSavedPaths(readSavedPaths());
  }, []);

  const saveCurrentAsNamedPath = useCallback(() => {
    const name = (saveName || '').trim() || `Path ${new Date().toLocaleString()}`;
    const snapshot = {
      id: `saved-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      name,
      createdAt: Date.now(),
      nodes,
      edges,
    };
    const list = readSavedPaths();
    list.unshift(snapshot);
    writeSavedPaths(list);
    setSavedPaths(list);
    setSaveName('');
    // Save to Supabase as well if session exists
    (async () => {
      try {
        const supaUser = await getSessionUser();
        if (supaUser?.id) {
          await supaCreateSavedPath(supaUser.id, name, nodes, edges);
        }
      } catch (e) {}
    })();
  }, [nodes, edges, saveName]);

  const loadSavedPath = useCallback((id) => {
    const list = readSavedPaths();
    const found = list.find((p) => p.id === id);
    if (found && (found.nodes || found.edges)) {
      setNodes(found.nodes || []);
      setEdges(found.edges || []);
    } else {
      // Try fetch from Supabase if local copy doesn't have payload
      (async () => {
        try {
          const supaUser = await getSessionUser();
          if (supaUser?.id) {
            const remote = await supaGetSavedPath(supaUser.id, id);
            if (remote) {
              setNodes(remote.nodes || []);
              setEdges(remote.edges || []);
            }
          }
        } catch (e) {}
      })();
    }
    setTimeout(() => {
      const current = getViewport();
      setViewport({ x: current.x, y: current.y, zoom: 0.85 });
    }, 50);
  }, [setNodes, setEdges, setViewport, getViewport]);

  const deleteSavedPath = useCallback((id) => {
    const list = readSavedPaths();
    const next = list.filter((p) => p.id !== id);
    writeSavedPaths(next);
    setSavedPaths(next);
    (async () => {
      try {
        const supaUser = await getSessionUser();
        if (supaUser?.id) {
          await supaDeleteSavedPath(supaUser.id, id);
        }
      } catch (e) {}
    })();
  }, []);

  const onConnect = useCallback(
    (params) => {
      // Ensure we have source and target
      if (!params.source || !params.target) {
        console.warn('Invalid connection params:', params);
        return;
      }

      const sourceNode = nodes.find(node => node.id === params.source);
      const targetNode = nodes.find(node => node.id === params.target);
      
      // Prevent self-connections
      if (params.source === params.target) {
        return;
      }

      // Determine edge color based on source node type
      let edgeColor = '#9ca3af'; // default gray
      if (sourceNode) {
        if (sourceNode.data.type === 'main') edgeColor = '#3b82f6'; // blue
        else if (sourceNode.data.type === 'milestone') edgeColor = '#10b981'; // green
        else if (sourceNode.type === 'action') edgeColor = '#8b5cf6'; // purple
      }

      // Generate unique edge ID
      const edgeId = `edge-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

      const newEdge = {
        id: edgeId,
        source: params.source, // FROM this node
        target: params.target, // TO this node (arrow points here)
        sourceHandle: params.sourceHandle,
        targetHandle: params.targetHandle,
        type: 'custom',
        style: { 
          stroke: edgeColor, 
          strokeWidth: 1 
        },
        animated: false,
        markerEnd: {
          type: 'arrowclosed',
          color: edgeColor,
        }
      };

      setEdges((eds) => addEdge(newEdge, eds));
    },
    [setEdges, nodes]
  );

  const addNode = useCallback(() => {
    const newNode = {
      id: `${Date.now()}`,
      type: selectedNodeType,
      position: { x: Math.random() * 400 + 100, y: Math.random() * 300 + 100 },
      data: { 
        label: 'New Node', 
        description: '', 
        type: selectedNodeType === 'goal' ? 'milestone' : 'action' 
      },
    };
    setNodes((nds) => [...nds, newNode]);
  }, [selectedNodeType, setNodes]);

  const deleteNode = useCallback((nodeId) => {
    setNodes((nds) => nds.filter((node) => node.id !== nodeId));
    setEdges((eds) => eds.filter((edge) => edge.source !== nodeId && edge.target !== nodeId));
  }, [setNodes, setEdges]);

  const onNodeDoubleClick = useCallback((event, node) => {
    setEditingNode(node);
    setNodeForm({
      label: node.data.label,
      description: node.data.description || '',
      type: node.data.type || 'goal'
    });
    setActiveTab('details');
    setShowNodePanel(true);
  }, []);

  const updateNode = () => {
    if (!editingNode) return;

    setNodes((nds) =>
      nds.map((node) =>
        node.id === editingNode.id
          ? {
              ...node,
              data: {
                ...node.data,
                label: nodeForm.label,
                description: nodeForm.description,
                type: nodeForm.type,
              },
            }
          : node
      )
    );
    closeModal();
    setEditingNode(null);
  };

  const clearDiagram = () => {
    if (window.confirm('Are you sure you want to clear the entire diagram?')) {
      setNodes(initialNodes);
      setEdges(initialEdges);
    }
  };

  return (
    <div className="h-full bg-gray-50 overflow-hidden relative">
      {/* Bottom Right Panel */}
      <div 
        className="absolute bottom-4 z-40 w-72 transition-all duration-500 ease-in-out"
        style={{
          right: isLeftPanelVisible ? '16px' : '-288px', // 288px = w-72 width
        }}
      >
        <div 
          className="flex flex-col overflow-hidden" 
          style={{ 
            height: 'fit-content', 
            maxHeight: 'calc(100vh - 8rem)', 
            backgroundColor: '#ffffff',
            borderRadius: '16px',
            border: '1px solid #e5e7eb',
            boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 20px -10px rgba(0, 0, 0, 0.04)'
          }}
        >
          {/* Header */}
          <div className="p-4" style={{ borderBottom: '1px solid #f3f4f6' }}>
            <h2 className="text-sm font-medium text-gray-900">Goal Planner</h2>
            <p className="text-xs text-gray-600 mt-1">Drag & drop to create your roadmap</p>
          </div>

          {/* Node Types */}
          <div className="p-4" style={{ borderBottom: '1px solid #f9fafb' }}>
            <h3 className="text-xs font-medium text-gray-700 mb-3">Drag Elements</h3>
            <div className="space-y-3">
              {/* Goal Node */}
              <div
                className="w-full text-left p-3 text-xs transition-all duration-200 cursor-grab active:cursor-grabbing"
                style={{
                  backgroundColor: '#f8faff',
                  borderRadius: '8px',
                  border: '1px solid #e5e7eb',
                  boxShadow: '0 2px 8px -2px rgba(59, 130, 246, 0.1)'
                }}
                draggable
                onDragStart={(event) => onDragStart(event, 'goal')}
                onMouseEnter={(e) => {
                  e.target.style.backgroundColor = '#f0f9ff';
                  e.target.style.boxShadow = '0 4px 12px -2px rgba(59, 130, 246, 0.15)';
                  e.target.style.transform = 'scale(1.02)';
                }}
                onMouseLeave={(e) => {
                  e.target.style.backgroundColor = '#f8faff';
                  e.target.style.boxShadow = '0 2px 8px -2px rgba(59, 130, 246, 0.1)';
                  e.target.style.transform = 'scale(1)';
                }}
              >
                <div className="flex items-center mb-2">
                  <svg className="w-4 h-4 text-blue-600 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
                  </svg>
                  <div className="font-medium text-blue-900">Goal/Milestone</div>
                </div>
                <div className="text-blue-700">Main objectives</div>
              </div>
              
              {/* Action Node */}
              <div
                className="w-full text-left p-3 text-xs transition-all duration-200 cursor-grab active:cursor-grabbing"
                style={{
                  backgroundColor: '#faf8ff',
                  borderRadius: '8px',
                  border: '1px solid #e5e7eb',
                  boxShadow: '0 2px 8px -2px rgba(139, 92, 246, 0.1)'
                }}
                draggable
                onDragStart={(event) => onDragStart(event, 'action')}
                onMouseEnter={(e) => {
                  e.target.style.backgroundColor = '#f5f3ff';
                  e.target.style.boxShadow = '0 4px 12px -2px rgba(139, 92, 246, 0.15)';
                  e.target.style.transform = 'scale(1.02)';
                }}
                onMouseLeave={(e) => {
                  e.target.style.backgroundColor = '#faf8ff';
                  e.target.style.boxShadow = '0 2px 8px -2px rgba(139, 92, 246, 0.1)';
                  e.target.style.transform = 'scale(1)';
                }}
              >
                <div className="flex items-center mb-2">
                  <svg className="w-4 h-4 text-purple-600 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                  <div className="font-medium text-purple-900">Action Step</div>
                </div>
                <div className="text-purple-700">Tasks to complete</div>
              </div>
            </div>
          </div>

          {/* Suggested Paths */}
          <div className="p-4" style={{ borderBottom: '1px solid #f3f4f6' }}>
            <h3 className="text-xs font-medium text-gray-700 mb-3">Suggested Paths</h3>
            <div className="space-y-2">
              <button
                onClick={() => applyPathTemplate('Software Engineer')}
                className="w-full text-left p-3 text-xs transition-all duration-200 hover:scale-102"
                style={{
                  backgroundColor: '#f0f9ff',
                  borderRadius: '8px',
                  border: '1px solid #e5e7eb',
                  boxShadow: '0 2px 8px -2px rgba(59, 130, 246, 0.08)'
                }}
              >
                <div className="flex items-center">
                  <svg className="w-4 h-4 text-blue-600 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4" />
                  </svg>
                  <div className="font-medium text-blue-900">Software Engineer</div>
                </div>
                <div className="text-blue-700 mt-1">Auto‑generate roadmap</div>
              </button>

              <button
                onClick={() => applyPathTemplate('Medical Doctor')}
                className="w-full text-left p-3 text-xs transition-all duration-200 hover:scale-102"
                style={{
                  backgroundColor: '#fff7ed',
                  borderRadius: '8px',
                  border: '1px solid #e5e7eb',
                  boxShadow: '0 2px 8px -2px rgba(245, 158, 11, 0.08)'
                }}
              >
                <div className="flex items-center">
                  <svg className="w-4 h-4 text-amber-600 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v8m-4-4h8" />
                  </svg>
                  <div className="font-medium text-amber-900">Medical Doctor</div>
                </div>
                <div className="text-amber-700 mt-1">Auto‑generate roadmap</div>
              </button>
            </div>
          </div>

          {/* Controls */}
          <div className="p-4">
            <button
              onClick={clearDiagram}
              className="w-full p-3 text-xs transition-all duration-200 hover:scale-102"
              style={{
                backgroundColor: '#fef8f8',
                borderRadius: '8px',
                border: '1px solid #e5e7eb',
                boxShadow: '0 2px 8px -2px rgba(239, 68, 68, 0.1)',
                color: '#dc2626'
              }}
              onMouseEnter={(e) => {
                e.target.style.backgroundColor = '#fef2f2';
                e.target.style.boxShadow = '0 4px 12px -2px rgba(239, 68, 68, 0.15)';
              }}
              onMouseLeave={(e) => {
                e.target.style.backgroundColor = '#fef8f8';
                e.target.style.boxShadow = '0 2px 8px -2px rgba(239, 68, 68, 0.1)';
              }}
            >
              Clear Diagram
            </button>
          </div>

          {/* Save/Load Paths */}
          <div className="p-4" style={{ borderTop: '1px solid #f9fafb' }}>
            <h3 className="text-xs font-medium text-gray-700 mb-3">Save Current Path</h3>
            <div className="flex items-center space-x-2 mb-3">
              <input
                type="text"
                value={saveName}
                onChange={(e) => setSaveName(e.target.value)}
                placeholder="Name your path"
                className="flex-1 px-3 py-2 text-xs border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-gray-50"
              />
              <button
                onClick={saveCurrentAsNamedPath}
                className="px-3 py-2 text-xs bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Save
              </button>
            </div>

            <h3 className="text-xs font-medium text-gray-700 mb-2">My Saved Paths</h3>
            <div className="space-y-2 max-h-48 overflow-auto pr-1">
              {savedPaths.length === 0 && (
                <div className="text-xs text-gray-500">No saved paths yet.</div>
              )}
              {savedPaths.map((p) => (
                <div key={p.id} className="flex items-center justify-between p-2 border border-gray-200 rounded-lg hover:bg-gray-50">
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-gray-800 truncate">{p.name}</div>
                    <div className="text-[10px] text-gray-500">{new Date(p.createdAt).toLocaleString()}</div>
                  </div>
                  <div className="flex items-center space-x-2 ml-2">
                    <button onClick={() => loadSavedPath(p.id)} className="px-2 py-1 text-[10px] bg-gray-800 text-white rounded-md hover:bg-gray-900">Load</button>
                    <button onClick={() => deleteSavedPath(p.id)} className="px-2 py-1 text-[10px] bg-red-50 text-red-600 rounded-md border border-red-200 hover:bg-red-100">Delete</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Toggle Button */}
      <button
        onClick={() => setIsLeftPanelVisible(!isLeftPanelVisible)}
        className="absolute bottom-4 z-50 transition-all duration-500 ease-in-out"
        style={{
          right: isLeftPanelVisible ? '304px' : '16px', // 304px = panel width + 16px gap
          backgroundColor: 'white',
          border: '1px solid #e5e7eb',
          borderRadius: '50%',
          padding: '8px',
          boxShadow: '0 2px 4px -1px rgba(0, 0, 0, 0.06)',
        }}
        onMouseEnter={(e) => {
          e.target.style.boxShadow = '0 4px 8px -2px rgba(0, 0, 0, 0.1)';
          e.target.style.transform = 'scale(1.05)';
        }}
        onMouseLeave={(e) => {
          e.target.style.boxShadow = '0 2px 4px -1px rgba(0, 0, 0, 0.06)';
          e.target.style.transform = 'scale(1)';
        }}
      >
        <svg
          className="w-5 h-5 text-gray-600"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d={isLeftPanelVisible ? "M9 5l7 7-7 7" : "M15 19l-7-7 7-7"}
          />
        </svg>
      </button>

      {/* Main Canvas */}
      <div className="w-full h-full relative">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          onNodeDoubleClick={onNodeDoubleClick}
          onDrop={onDrop}
          onDragOver={onDragOver}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          connectionLineStyle={{ stroke: '#d1d5db', strokeWidth: 1 }}
          defaultEdgeOptions={{ 
            type: 'custom',
            style: { stroke: '#9ca3af', strokeWidth: 1 } 
          }}
          fitView={false}
          defaultViewport={{ x: 0, y: 0, zoom: 0.85 }}
          className="bg-gray-50"
          proOptions={{ hideAttribution: true }}
          connectionMode="strict"
          snapToGrid={false}
          snapGrid={[15, 15]}
          deleteKeyCode={['Backspace', 'Delete']}
        >
          <Background color="#f3f4f6" gap={20} size={1} />
          <Controls className="bg-white border border-gray-200 rounded shadow-sm" />
          
          <Panel position="top-left" className="bg-white border border-gray-200 rounded shadow-sm p-2">
            <div className="text-xs text-gray-600">
              Double-click nodes to edit • Drag to connect
            </div>
          </Panel>
        </ReactFlow>

        {/* Smooth Modal Edit Panel */}
        {showNodePanel && editingNode && (
          <>
            {/* Backdrop */}
            <div 
              className="fixed inset-0 z-50 transition-all duration-300 ease-out"
              style={{
                backgroundColor: 'rgba(0, 0, 0, 0.6)',
                backdropFilter: 'blur(8px)',
              }}
              onClick={closeModal}
            />
            
            {/* Modal */}
            <div 
              className="fixed z-50 transition-all duration-500 ease-out flex"
              style={{
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
                width: '60vw',
                height: '55vh',
                minWidth: '700px',
                minHeight: '350px',
                backgroundColor: '#ffffff',
                borderRadius: '30px',
                border: '1px solid #f1f5f9',
                boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25), 0 0 0 1px rgba(255, 255, 255, 0.05)',
                animation: isClosing ? 'slideOutToTop 0.3s ease-in' : 'slideInFromTop 0.5s ease-out',
                overflow: 'hidden',
              }}
            >
              {/* Left Sidebar Navigation */}
              <div className="w-48 bg-gray-50 border-r border-gray-100 flex flex-col">
                {/* Header */}
                <div className="p-4 border-b border-gray-100">
                  <h3 className="text-sm font-semibold text-gray-900 truncate">{editingNode?.data?.label || 'Node Details'}</h3>
                  <p className="text-xs text-gray-500 mt-1 line-clamp-2">{editingNode?.data?.description || 'Manage your goal or action'}</p>
                </div>
                
                {/* Navigation */}
                <div className="flex-1 p-3 space-y-1">
                  <button
                    onClick={() => setActiveTab('details')}
                    className={`w-full flex items-center px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
                      activeTab === 'details'
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'text-gray-700 hover:bg-white hover:shadow-sm'
                    }`}
                  >
                    <svg className="w-4 h-4 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    Details
                  </button>
                  
                  <button
                    onClick={() => setActiveTab('tasks')}
                    className={`w-full flex items-center px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
                      activeTab === 'tasks'
                        ? 'bg-green-600 text-white shadow-sm'
                        : 'text-gray-700 hover:bg-white hover:shadow-sm'
                    }`}
                  >
                    <svg className="w-4 h-4 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                    </svg>
                    Tasks
                  </button>
                  
                  <button
                    onClick={() => setActiveTab('notes')}
                    className={`w-full flex items-center px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
                      activeTab === 'notes'
                        ? 'bg-purple-600 text-white shadow-sm'
                        : 'text-gray-700 hover:bg-white hover:shadow-sm'
                    }`}
                  >
                    <svg className="w-4 h-4 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                    </svg>
                    Notes
                  </button>
                </div>
                
                {/* Actions */}
                <div className="p-3 border-t border-gray-100 space-y-2">
                  <button
                    onClick={updateNode}
                    className="w-full flex items-center justify-center px-3 py-2.5 bg-blue-600 text-white text-sm font-medium rounded-xl hover:bg-blue-700 transition-all duration-200 shadow-sm"
                  >
                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    Save Changes
                  </button>
                  
                  <button
                    onClick={() => deleteNode(editingNode.id)}
                    className="w-full flex items-center justify-center px-3 py-2.5 bg-red-50 text-red-600 text-sm font-medium rounded-xl hover:bg-red-100 transition-all duration-200 border border-red-200"
                  >
                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                    Delete Node
                  </button>
                </div>
              </div>

              {/* Main Content Area */}
              <div className="flex-1 flex flex-col">
                {/* Content */}
                <div className="flex-1 p-6 overflow-y-auto">
                  {activeTab === 'details' && (
                    <div className="space-y-6">
                      {editingNode?.data?.type === 'profile' ? (
                        <div className="space-y-4">
                          <div className="text-center mb-6">
                            <div className="w-16 h-16 bg-amber-100 rounded-full flex items-center justify-center mx-auto mb-3">
                              <svg className="w-8 h-8 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 21v-4m0 0V5a2 2 0 012-2h6.5l1 1H21l-3 6 3 6h-8.5l-1-1H5a2 2 0 00-2 2zm9-13.5V9" />
                              </svg>
                            </div>
                            <h3 className="text-lg font-semibold text-gray-900">{editingNode?.data?.userInfo?.firstName || 'User'}'s Profile</h3>
                          </div>
                          
                          <div className="grid grid-cols-2 gap-4">
                            <div className="bg-gray-50 p-3 rounded-lg">
                              <span className="text-xs text-gray-500">Email</span>
                              <p className="font-medium text-sm">{editingNode?.data?.userInfo?.email || 'Not provided'}</p>
                            </div>
                            <div className="bg-gray-50 p-3 rounded-lg">
                              <span className="text-xs text-gray-500">Join Date</span>
                              <p className="font-medium text-sm">{editingNode?.data?.userInfo?.joinDate || 'Today'}</p>
                            </div>
                            <div className="bg-blue-50 p-3 rounded-lg">
                              <span className="text-xs text-blue-600">Total Goals</span>
                              <p className="font-bold text-lg text-blue-700">{editingNode?.data?.userInfo?.goals || 0}</p>
                            </div>
                            <div className="bg-green-50 p-3 rounded-lg">
                              <span className="text-xs text-green-600">Achievements</span>
                              <p className="font-bold text-lg text-green-700">{editingNode?.data?.userInfo?.achievements || 0}</p>
                            </div>
                          </div>
                          
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Profile Description</label>
                            <textarea
                              value={nodeForm.description}
                              onChange={(e) => setNodeForm({ ...nodeForm, description: e.target.value })}
                              className="w-full px-4 py-3 text-sm border border-gray-200 rounded-xl focus:ring-2 focus:ring-amber-500 focus:border-amber-500 transition-all duration-200 resize-none bg-gray-50 focus:bg-white"
                              rows={3}
                              placeholder="Tell us about yourself and your goals..."
                            />
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-4">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Title</label>
                            <input
                              type="text"
                              value={nodeForm.label}
                              onChange={(e) => setNodeForm({ ...nodeForm, label: e.target.value })}
                              className="w-full px-4 py-3 text-sm border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 bg-gray-50 focus:bg-white"
                              placeholder="Enter node title"
                              autoFocus
                            />
                          </div>

                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
                            <textarea
                              value={nodeForm.description}
                              onChange={(e) => setNodeForm({ ...nodeForm, description: e.target.value })}
                              className="w-full px-4 py-3 text-sm border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 resize-none bg-gray-50 focus:bg-white"
                              rows={4}
                              placeholder="Add a detailed description"
                            />
                          </div>

                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Type</label>
                            <select
                              value={nodeForm.type}
                              onChange={(e) => setNodeForm({ ...nodeForm, type: e.target.value })}
                              className="w-full px-4 py-3 text-sm border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 bg-gray-50 focus:bg-white"
                            >
                              <option value="main">Main Goal</option>
                              <option value="milestone">Milestone</option>
                              <option value="action">Action</option>
                              <option value="profile">Profile</option>
                            </select>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                  
                  {activeTab === 'tasks' && (
                    <div className="space-y-6">
                      <div className="flex items-center justify-between">
                        <h4 className="text-lg font-semibold text-gray-900">Task Management</h4>
                        <button className="px-4 py-2 text-sm font-medium text-blue-600 bg-blue-50 rounded-xl hover:bg-blue-100 transition-all duration-200 border border-blue-200">
                          + Add New Task
                        </button>
                      </div>
                      
                      <div className="space-y-3">
                        <div className="flex items-center p-4 bg-gray-50 rounded-xl border border-gray-100 hover:bg-gray-100 transition-all duration-200">
                          <input type="checkbox" className="w-4 h-4 text-blue-600 rounded mr-4" />
                          <div className="flex-1">
                            <span className="text-sm font-medium text-gray-900">Complete project setup</span>
                            <p className="text-xs text-gray-500 mt-1">Set up development environment and dependencies</p>
                          </div>
                        </div>
                        
                        <div className="flex items-center p-4 bg-green-50 rounded-xl border border-green-100">
                          <input type="checkbox" className="w-4 h-4 text-green-600 rounded mr-4" defaultChecked />
                          <div className="flex-1">
                            <span className="text-sm font-medium text-gray-600 line-through">Define requirements</span>
                            <p className="text-xs text-gray-400 mt-1 line-through">Gather and document all project requirements</p>
                          </div>
                        </div>
                        
                        <div className="flex items-center p-4 bg-gray-50 rounded-xl border border-gray-100 hover:bg-gray-100 transition-all duration-200">
                          <input type="checkbox" className="w-4 h-4 text-blue-600 rounded mr-4" />
                          <div className="flex-1">
                            <span className="text-sm font-medium text-gray-900">Create wireframes</span>
                            <p className="text-xs text-gray-500 mt-1">Design user interface mockups and flows</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                  
                  {activeTab === 'notes' && (
                    <div className="space-y-6">
                      <div className="flex items-center justify-between">
                        <h4 className="text-lg font-semibold text-gray-900">Quick Notes</h4>
                        <span className="text-sm text-gray-500 bg-gray-100 px-3 py-1 rounded-full">Auto-saved</span>
                      </div>
                      
                      <div className="space-y-4">
                        <textarea
                          className="w-full h-64 px-4 py-3 text-sm border border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all duration-200 resize-none bg-gray-50 focus:bg-white"
                          placeholder="Add your notes, ideas, brainstorming, or reminders here..."
                          defaultValue="Project Notes:

• Remember to check with the design team for final approval
• Consider budget constraints - max $5000
• Timeline: 2 weeks for MVP
• Key stakeholders: John, Sarah, Michael

Ideas:
- Could implement dark mode
- Add mobile responsiveness
- Consider accessibility features"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
            
            {/* CSS Animation Styles */}
            <style jsx>{`
              @keyframes slideInFromTop {
                0% {
                  opacity: 0;
                  transform: translate(-50%, -60%) scale(0.95);
                }
                100% {
                  opacity: 1;
                  transform: translate(-50%, -50%) scale(1);
                }
              }
              
              @keyframes slideOutToTop {
                0% {
                  opacity: 1;
                  transform: translate(-50%, -50%) scale(1);
                }
                100% {
                  opacity: 0;
                  transform: translate(-50%, -60%) scale(0.95);
                }
              }
            `}</style>
          </>
        )}
      </div>
    </div>
  );
};

const MyGoalWithProvider = () => (
  <ReactFlowProvider>
    <MyGoal />
  </ReactFlowProvider>
);

export default MyGoalWithProvider;