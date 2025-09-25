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
 * @returns [activePath, appendChild, activeLeftNode, activeRightNode]
 * - activePath: the current active path of messages to be displayed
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

  const [activePath, setActivePath] = useState<Message[]>([root]);

  /**
   * Append a child node to a given node
   *
   * @param node parent node
   * @param child child node to be appended
   */
  function appendChild(node: Message, child: Message) {
    child.parent = node;
    node.children.push(child);
    node.activeChildren = node.children.length - 1;
    setActivePath(getPath(root));
  }

  /**
   * Get the active path to be displayed
   *
   * @param root root node of the tree
   * @returns array of messages representing the active path, from top to bottom
   */
  function getPath(root: Message): Message[] {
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
   * Navigate to the left sibling of the current node
   *
   * @param node current node
   */
  function activeLeftNode(node: Message) {
    if (canActiveLeftNode(node)) {
      node.parent!.activeChildren -= 1;
    }
    setActivePath(getPath(root));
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
    setActivePath(getPath(root));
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

  return [activePath, appendChild, activeLeftNode, activeRightNode] as [
    Message[],
    (node: Message, child: Message) => void,
    (node: Message) => void,
    (node: Message) => void
  ];
}

export default useMessageTree;
export type { Message };
