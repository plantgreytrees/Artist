# Mobile reference (Expo, React Native)

Load this for mobile stacks. Reuse first: check the DESIGN.md Components, Layouts and Packages inventories before adding anything.

## Accessibility
- Interactive elements get `accessible`, `accessibilityLabel` and `accessibilityRole` (`button`, `link`, `header`, `image`, ...); add `accessibilityState` where relevant.
- Touch targets at least 44 x 44 pt.
- Never rely on colour alone for state.

## Layout
- Respect safe-area insets with `react-native-safe-area-context` (`SafeAreaView` or `useSafeAreaInsets`).
- Use `Platform.select` for platform differences instead of scattered `Platform.OS` checks.
- Take spacing, colour and type from DESIGN.md tokens via a shared theme module, not inline literals.
- Keep one theme object per brand, each with light and dark values for every semantic token; pick the scheme with `useColorScheme` and the brand from the theme provider. Components read semantic keys (`theme.color.action.primary`), never literals.
- A variant-bearing or brand-overridden component reads its own keys (`theme.component.button.paddingX`) that alias semantic keys in the theme object, recorded in DESIGN.md's Component tokens table; never a literal.
- Every animation uses the Motion tokens and respects reduced motion: `AccessibilityInfo.isReduceMotionEnabled`, or reanimated `useReducedMotion`.

## Component security

These cover the component only. App-level security (auth, secrets, storage, dependencies) is out of scope here.

- No raw-HTML sink fed by a prop. A `WebView` never takes `source={{ html }}` or `injectedJavaScript` built from a prop, a fetched value or user input. Render native text and views. If a `WebView` must show such content, report the site for human review. On Expo web the web reference's lines apply too.
- URL-bearing props are scheme-checked, because React Native does not do it. Before `Linking.openURL` or a `WebView` `source.uri` built from a prop or from data, allow only the schemes you expect (`https:`, and `mailto:` or `tel:` where meant).
- Spread only typed pass-through props, never a data object. An API response or route parameters are never spread onto a component: pick the fields by name.

## Verification
Native screens cannot be measured by `verify.mjs` directly. Choose one:

1. Expo web: the user starts it (`npx expo start --web`, default `http://localhost:8081`); never start it yourself. Run `verify.mjs` on that URL.
2. Manual screenshots: the user saves screenshots to `.artist/manual/<width>.png`. `create` passes these to the critic in place of verify's screenshots, and marks CWV and axe as not measured for the round.
