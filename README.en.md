# Mathematics Atlas

**0.3.0-rc.1 · Public source snapshot** · [CI runs](https://github.com/fy2v5tpzk4-create/mathematics-atlas/actions/workflows/ci.yml)　[中文](README.md) · [Release manifest](RELEASE_MANIFEST.md) · [Third-party notices](THIRD_PARTY.txt)

An offline bilingual mathematics workspace. Calculations, graphs, exercises and marking run locally without accounts, servers, telemetry or an online solver. Course references cover the common 2026 and 2027 exam years for 0580, 9709 and 9231. The project is independent of Cambridge. Its exercises are unofficial.

## Build and run

Clone this repository or extract the GitHub source archive into an empty directory. From the directory containing `package.json`, use Node 24.22.3 and npm 11.19.1. Installing dependencies normally requires registry access. With a fully populated matching cache you can add `--offline` to the first command.

```sh
npm ci --no-audit --no-fund
npm run build
npm test
```

Open **`dist/Mathematics-Atlas.html`** in a modern browser that permits local JavaScript and supports BigInt. Open **`dist/Routes.html`** for the learning paths. Keep both files in the same folder. The root `Routes.html` is a build input. No Node, Python or network is needed at runtime. Some file previewers and managed browsers block local scripts. Keep device protections enabled.

## Try a lesson

Select EN. Choose Quadratic graphs & equations or Probability & tree diagrams on the graph home screen. Predict, practise, review feedback, retry and take a quiz. Switch language, theme or panels in the toolbar. Swipe the mode bar on narrow screens. [Learning paths](docs/ROUTES.md) · [Teaching guide](docs/TEACHING.md)

|Workspace|Try it|
|---|---|
|[Calculator](docs/MATH.md)|Check excluded values with `(x^2-1)/(x-1)=2` or define `f(x) := x^2+1`.|
|[Graphs](docs/graph.md)|Drag parameter a to move the secant. Try surface intersections in model 45.|
|[Geometry](docs/geo.md)|Construct an object, then drag its free points in Move mode.|
|[Advanced](docs/advanced.md)|Compare two step sizes against an analytical reference for `x-y`.|
|[Statistics](docs/stats.md)|Highlight intervals and replay a seeded trial.|
|[Practice](docs/learn.md)|Try section checks or a timed practice paper.|
|[Teaching](docs/teacher.md)|Edit an activity and export separate worksheets.|

## Known limitations

- This RC has not met the 1.0 acceptance criteria. Each of the 187 sections has a quick check. Extended practice covers 36 sections. Independent teacher review and physical iPad Safari, Windows and macOS testing remain open.
- The solver and automatic steps cover selected forms. Sampling may miss intersections or discontinuities. Dragging cannot establish a theorem. Written proofs require human assessment. There is no exam proctoring.
- Browser storage depends on the profile and file location. Moving files, clearing storage, private browsing and simultaneous edits can lose work. Export a JSON backup via Files. Plaintext archives can contain answers and comments. Only share reviewed student copies.
- Public practice values and grading logic are visible in the source. Distribute student sheets separately for exercises without answers.

[Bank policy](docs/BANK.md) · [Item inventory](docs/BANK_INVENTORY.csv) · [Practice papers](docs/PAPERS.csv) · [Syllabus references](docs/SYLLABUS.md) · [Coverage](docs/COVERAGE.csv) · [Activities](docs/ACTIVITIES.csv)

## Maintenance and licence

The original code and accompanying original project documentation use the [MIT licence](LICENSE). Third-party terms remain in force. Read the [rights notes](docs/RIGHTS.md) before redistribution. `private: true` prevents accidental npm publication. CI runs checks only.

[Build and test](docs/BUILD.md) · [Interfaces](docs/INTERFACES.md) · [Security](SECURITY.md) · [Contributing](CONTRIBUTING.md) · [Conduct](CODE_OF_CONDUCT.md) · [Changes](CHANGELOG.md)
