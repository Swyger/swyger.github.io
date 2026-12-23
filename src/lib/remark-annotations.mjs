import { defineMdastPlugin } from 'satteri';

export default defineMdastPlugin({
  name: 'annotation-directives',
  containerDirective(node, context) {
    if (node.name === 'annotation') {
      const id = node.attributes?.id?.trim();
      if (!id) {
        throw new Error('Annotation directives require an id attribute.');
      }

      context.setProperty(node, 'data', {
        ...node.data,
        hName: 'div',
        hProperties: {
          class: 'annotation-content',
          id,
          hidden: true,
        },
      });
      return;
    }

    if (node.name === 'image-gallery') {
      context.setProperty(node, 'data', {
        ...node.data,
        hName: 'div',
        hProperties: {
          class: 'image-gallery',
        },
      });
      return;
    }

    if (node.name === 'gallery-item') {
      context.setProperty(node, 'data', {
        ...node.data,
        hName: 'figure',
      });
      const caption = node.children.at(-1);
      if (caption?.type === 'paragraph') {
        context.setProperty(caption, 'data', {
          ...caption.data,
          hName: 'figcaption',
        });
      }
    }
  },
});
