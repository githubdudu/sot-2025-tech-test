import { useState } from "react";

// Keep the existing interfaces
// Tried Class Message and Class MessageTree, but the internal object mutations were not detected by React's state management automatically. Use a counter or timestamp to force updates kind of weird.
interface Message {
  type: "human" | "robot";
  content: string;
  id: string;
  // new fields for tree structure
  children: Message[];
  parent: Message | null;
  activeChildren: number;
}

/**
 * A hook to manage a tree structure of messages
 *
 * @returns [getPath, appendChild, activeLeftNode, activeRightNode]
 * - getPath: function to get the active path from the root to the current active leaf node
 * - appendChild: function to append a child message to a given message node
 * - activeLeftNode: function to navigate to the left sibling of the current message node
 * - activeRightNode: function to navigate to the right sibling of the current message node
 */
function useMessageTree() {
  const [root] = useState<Message>({
    type: "human",
    content: "root",
    id: "root",
    children: [],
    parent: null,
    activeChildren: -1,
  });

  /**
   * Append a child node at the specified level of the tree
   *
   * @param depth level of the tree to which the child node should be appended
   * @param child child node to be appended
   */
  function addChild(depth: number, child: Message) {
    if (!child) return;
    if (depth <= 0) {
      console.log("Depth must be greater than 0, can't add child to root");
      return;
    }

    // Find the parent node at the specified level
    const parent = getActiveLeafAtDepth(depth - 1);

    child.parent = parent;
    parent?.children.push(child);
    parent!.activeChildren = parent!.children.length - 1;
  }

  function getActiveLeafAtDepth(depth: number): Message | null {
    if (depth < 0) return null;
    if (depth === 0) return root;
    
    let current = root;
    for (let i = 0; i < depth; i++) {
      if (current.children.length > 0) {
        current = current.children[current.activeChildren];
      }
    }
    return current;
  }

  /**
   * Get the active path to be displayed
   *
   * @param root root node of the tree
   * @returns array of messages representing the active path, from top to bottom
   */
  function getPath(): Message[] {
    if (!root) return [];

    const activeNodes: Message[] = [];
    let temp = root;

    // Add non-leaf nodes
    while (!isLeaf(temp)) {
      activeNodes.push(temp);
      temp = temp.children[temp.activeChildren];
    }

    // Add the last leaf node
    activeNodes.push(temp);

    return activeNodes;
  }

  /**
   * Exclude the root node. Get the active path to be displayed
   * @returns the active path excluding the root node
   */
  function getMessages(): Message[] {
    return getPath().slice(1);
  }
  /**
   * Navigate to the left sibling of the current node
   *
   * @param node current node
   */
  function activeLeftNode(node: Message) {
    if (canActiveLeftNode(node)) {
      node.parent!.activeChildren -= 1;
    }
  }

  /**
   * Navigate to the right sibling of the current node
   *
   * @param node current node
   */
  function activeRightNode(node: Message) {
    if (canActiveRightNode(node)) {
      node.parent!.activeChildren += 1;
    }
  }

  /**
   * Check if the current node is the root in the tree
   *
   * @param node current node
   * @returns true if the current node is the root, false otherwise
   */
  function isRoot(node: Message): boolean {
    return node.parent === null;
  }

  /**
   * Check if the current node is a leaf in the tree
   *
   * @param node current node
   * @returns true if the current node is a leaf, false otherwise
   */
  function isLeaf(node: Message): boolean {
    return node.children.length === 0;
  }

  /**
   * A Helper function. Check if the current node has the left sibling
   *
   * @param node current node
   * @returns true if the current node has the left sibling, false otherwise
   */
  function canActiveLeftNode(node: Message): boolean {
    return !isRoot(node) && node.parent!.activeChildren > 0;
  }

  /**
   * A Helper function. Check if the current node has the right sibling
   *
   * @param node current node
   * @returns true if the current node has the right sibling, false otherwise
   */
  function canActiveRightNode(node: Message): boolean {
    return (
      !isRoot(node) &&
      node.parent!.activeChildren < node.parent!.children.length - 1
    );
  }

  return [getMessages, addChild, activeLeftNode, activeRightNode, canActiveLeftNode, canActiveRightNode] as [
    () => Message[],
    (depth: number, child: Message) => void,
    (node: Message) => void,
    (node: Message) => void,
    (node: Message) => boolean,
    (node: Message) => boolean
  ];
}

export default useMessageTree;
export type { Message };
