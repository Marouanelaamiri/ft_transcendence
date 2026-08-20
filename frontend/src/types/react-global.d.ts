declare module 'react' {
  const React: any;
  export default React;
  export * from 'react';
}

declare module 'react-dom' {
  const ReactDOM: any;
  export default ReactDOM;
}

declare namespace JSX {
  interface IntrinsicElements {
    [elemName: string]: any;
  }
}
