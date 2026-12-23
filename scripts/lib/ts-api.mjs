/**
 * TypeScript-backed props reader for the site API (TASK-061).
 *
 * The old reader matched interfaces with regexes, so aliases, intersections and conditional
 * types silently diverged from the real component API. This uses the TypeScript 5 compiler
 * (aliased as `typescript5`) because the repo's TypeScript 7 is the native build without a JS API.
 */
import { listDir } from './list-dir.mjs';
import path from 'node:path';
import ts from 'typescript5';

const walk = (dir, out = []) => {
  for (const entry of listDir(dir)) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (/\.(ts|tsx)$/.test(entry.name) && !/\.(stories|test)\./.test(entry.name)) out.push(full);
  }
  return out;
};

/** Joins the wrapped lines of a comment, the same for LF and CRLF sources; blank lines stay. */
const unwrap = (text) => text.replace(/\r\n?/g, '\n').replace(/(?<!\n)\n(?!\n)/g, ' ').trim();

export function createTsReader(srcDir) {
  const files = walk(srcDir);
  const program = ts.createProgram(files, {
    jsx: ts.JsxEmit.ReactJSX,
    target: ts.ScriptTarget.Latest,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    skipLibCheck: true,
    noEmit: true,
    strict: false,
    allowJs: false
  });
  const checker = program.getTypeChecker();
  const cache = new Map();

  const inLibrary = (declaration) => {
    const file = declaration.getSourceFile().fileName.replace(/\\/g, '/');
    return file.startsWith(srcDir.replace(/\\/g, '/'));
  };

  /** Own props of `XProps`: declared members and library `extends`/intersections, never DOM attrs. */
  function propsOf(component) {
    if (cache.has(component)) return cache.get(component);
    const wanted = `${component}Props`;
    let result = { props: [], extends: [] };

    // The component's own file first: `Select/types.ts` also declares a `SelectProps`, without the parts.
    const baseOf = (file) => path.basename(file).replace(/\.(ts|tsx)$/, '');
    const candidates = [
      ...files.filter((file) => baseOf(file) === component),
      ...files.filter((file) => baseOf(file) === 'types')
    ];
    for (const file of candidates) {
      const source = program.getSourceFile(file);
      if (!source) continue;
      for (const statement of source.statements) {
        const name =
          (ts.isInterfaceDeclaration(statement) || ts.isTypeAliasDeclaration(statement)) &&
          statement.name.text;
        if (name !== wanted) continue;

        const type = checker.getTypeAtLocation(statement);
        const extendsList = ts.isInterfaceDeclaration(statement)
          ? (statement.heritageClauses ?? []).flatMap((clause) =>
              clause.types.map((entry) => entry.getText().replace(/\s+/g, ' '))
            )
          : [];

        const props = [];
        for (const symbol of checker.getPropertiesOfType(type)) {
          const declaration = symbol.declarations?.[0];
          if (!declaration || !inLibrary(declaration)) continue;
          const propType = checker.getTypeOfSymbolAtLocation(symbol, statement);
          props.push({
            name: symbol.getName(),
            // The docs and the naming test use single-quoted literal unions.
            type: checker
              .typeToString(propType, statement, ts.TypeFormatFlags.NoTruncation)
              // A type of another module prints as import("C:/…/file").Name: keep only the name.
              .replace(/\bimport\("[^"]*"\)\./g, '')
              .replace(/"/g, "'"),
            optional: Boolean(symbol.flags & ts.SymbolFlags.Optional),
            doc: unwrap(ts.displayPartsToString(symbol.getDocumentationComment(checker)))
          });
        }
        result = { props, extends: extendsList };
        cache.set(component, result);
        return result;
      }
    }

    cache.set(component, result);
    return result;
  }

  return { propsOf };
}
