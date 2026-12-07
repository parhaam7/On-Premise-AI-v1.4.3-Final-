# Apple Design Language — HIG, Liquid Glass, and AI Implementation Reference

**Reference version:** 1.0  
**Compiled:** 2026-10-22  
**Primary scope:** Apple Human Interface Guidelines (HIG), Liquid Glass, the Apple Developer Design hub, official platform implementation documentation, and the resource index supplied by the user.  
**Companion machine-readable file:** [`apple_design_language_knowledge_base.json`](apple_design_language_knowledge_base.json)

> **Scope note:** This is a detailed, structured implementation reference for the supplied source set and the official Apple materials that could be reviewed during this pass. It is not a claim that every page in Apple's entire continuously updated documentation catalogue—or every paragraph of every linked page—has been reproduced here. The resource registry at the end preserves every distinct URL in the uploaded index and marks whether the page's contents were independently reviewed, indexed content was reviewed, or the URL was only inventoried. Treat Apple's live pages as authoritative when a page has changed.

## 1. How to use this reference

This guide has three evidence classes:

- **Apple guidance** — principles or behaviors supported by Apple HIG, developer documentation, or official WWDC-session material.
- **Implementation interpretation** — an engineering/design translation for HTML, CSS, and JavaScript. Apple does not publish Liquid Glass as a drop-in web CSS framework; these are approximations, not official Apple tokens or an exact native implementation.
- **Validation rule** — a testable condition an AI design agent should use when reviewing a result.

When guidance conflicts, resolve it in this order:

1. Current, directly relevant Apple HIG or API documentation for the target platform and SDK.
2. Current Apple Technology Overviews and implementation guidance.
3. Official Apple WWDC sessions that explain design intent or APIs.
4. Apple's design-resource files and platform conventions.
5. This guide's implementation interpretations.
6. Generic visual imitation or unsupported assumptions.

Never invent an Apple rule, design token, numeric dimension, API, or platform capability. If a decision is not explicit in the source set, record it as an implementation choice and validate it through usability and visual review.

## 2. Executive model: Apple design is a system, not a skin

Apple's current design framing joins visual language, information architecture, component behavior, accessibility, input modes, and adaptation across devices. Liquid Glass is a major expression of that system, but it does not replace HIG structure or interaction rules.

The most useful mental model is two related layers:

1. **Content layer:** the material being viewed, edited, browsed, or acted upon. Examples include text, lists, tables, maps, photos, documents, dashboards, timelines, and media.
2. **Functional layer:** navigation and controls that float above or frame the content. Liquid Glass is primarily intended for this layer: toolbars, tab bars, navigation controls, sidebars, and selected transient or interactive controls.

Standard materials and effects help structure content within the content layer. Liquid Glass distinguishes the functional layer from content without unnecessarily hiding the content. The material is not meant to turn every card, table, row, dashboard tile, or container into glass.

### Non-negotiable hierarchy rules

- Put the user's content and primary task first.
- Keep navigation and controls visually distinct from content.
- Reserve Liquid Glass for a small number of meaningful functional surfaces.
- Avoid **glass on glass**: do not stack Liquid Glass surfaces unless a current native pattern clearly calls for it.
- Do not apply Liquid Glass to a full content table, list, document, or primary content canvas merely for visual effect.
- Use standard materials, solid surfaces, and spacing to establish hierarchy inside content.
- Avoid heavy decorative borders and extra backgrounds around controls when they duplicate the hierarchy already communicated by system material, placement, grouping, and interaction states.
- Treat legibility, adaptability, and accessibility as required system behaviors—not finishing touches.

Sources: [Liquid Glass technology overview](https://developer.apple.com/documentation/technologyoverviews/liquid-glass), [HIG Materials](https://developer.apple.com/design/human-interface-guidelines/materials), [HIG Layout](https://developer.apple.com/design/human-interface-guidelines/layout), [Meet Liquid Glass — WWDC25](https://developer.apple.com/videos/play/wwdc2025/219/), [Get to know the new design system — WWDC25](https://developer.apple.com/videos/play/wwdc2025/356/).

## 3. Apple Design hub and HIG information architecture

### 3.1 Apple Design hub

The current [Apple Developer Design hub](https://developer.apple.com/design/) positions design as the way to create apps and games that integrate with Apple platforms. It routes designers to:

- **Human Interface Guidelines:** current interaction, component, platform, accessibility, and design-principle guidance.
- **Apple Design Resources:** official platform UI kits, app-icon production templates, color guides, and related assets; the page includes downloadable resources for Figma and Sketch where available.
- **Icon Composer:** a tool for designing app icons for the updated system appearance, including dynamic properties and effects.
- **SF Symbols:** Apple's symbol library (the page states more than 7,000 symbols), aligned with the San Francisco type system.
- **Pass Designer** and **Reality Composer Pro:** additional tools listed by the Design hub; availability may change.
- **Official design videos, developer stories, and Apple Design Awards:** examples and learning material, not substitutes for normative HIG guidance.

The Design Resources page is a platform-resource catalogue, not a single universal component library. Download the kit for the intended platform and OS version, then check its documentation and licensing/usage notes.

### 3.2 HIG structure

The HIG index currently organizes guidance into broad families. Use the live index to discover the current page names and newly added topics:

- **Design fundamentals:** Design principles; Designing for iOS; Designing for macOS; and other platform-specific getting-started material.
- **Foundations:** Accessibility, App icons, Branding, Color, Dark Mode, Icons, Images, Immersive experiences, Inclusion, Layout, Materials, Motion, Privacy, Right to left, SF Symbols, Spatial layout, Typography, Writing, and related foundational topics.
- **Patterns:** recurring experiences such as search, navigation, modality, feedback, onboarding, file management, settings, and other user tasks.
- **Components:** platform-specific guidance for standard controls and structural UI, including navigation bars, toolbars, tab bars, sidebars, lists and tables, buttons, menus, popovers, sheets, alerts, and progress indicators.
- **Inputs:** touch, pointer, keyboard, voice, gaze, and other ways people operate interfaces, varying by platform.
- **Technologies:** guidance for integrating Apple platform capabilities.

The HIG is a living reference. As of this compilation, Apple's design-principles page shows a June 8, 2026 change log entry, and several component pages include June 2026 updates. The supplied index therefore remains a valuable bibliography, but the live HIG is the current source of truth for organization and exact wording.

## 4. Apple's design principles

Apple's current design-principles page presents eight principles. Treat these as decision-making heuristics, not decorative adjectives.

### 4.1 Purpose — make something meaningful

Start from the actual need and value of the product. Keep the experience focused on the most important outcomes. Investigate existing solutions, then identify what is genuinely different or useful rather than reproducing patterns without a reason.

**Agent questions:** What user goal does this screen serve? What is the highest-value action or information? What is unnecessary for that goal?

### 4.2 Agency — let people do things their own way

Make actions direct and understandable. Preserve exploration where possible; do not trap people in a forced flow unless the task requires it. Keep people informed, provide clear feedback, and design recovery paths such as undo, back, cancel, or reversible changes.

**Agent questions:** Can someone predict what will happen? Is the current state visible? Can the user recover from an error without losing work?

### 4.3 Responsibility — act in people's best interest

Be transparent about the product's behavior and intentions. Ask for permissions with a relevant rationale; collect only necessary data; protect information against misuse and unintended consequences. Safety, privacy, and trust are product qualities.

**Agent questions:** Does the UI explain data collection or consequential permissions? Is sensitive information exposed unnecessarily? Are destructive or risky operations handled responsibly?

### 4.4 Familiarity — build on what people know

Use established concepts, predictable controls, and consistent interaction behavior. Repeat a pattern after introducing it, and provide recognizable feedback when an action is available, selected, completed, or unsuccessful. Familiarity reduces learning cost; novelty must earn its place.

**Agent questions:** Does the control behave as its appearance implies? Are common actions represented consistently? Is feedback clear?

### 4.5 Flexibility — adapt to diverse contexts and needs

Support different abilities, input methods, preferences, sizes, orientations, languages, and platform contexts. Keep important elements predictably placed as layouts adapt, and use motion to preserve context across transitions. Treat accessibility as a design requirement from the start.

**Agent questions:** What happens with larger text, RTL, keyboard-only navigation, reduced motion, increased contrast, or a narrower window?

### 4.6 Simplicity — be clear and direct

Simplicity does not mean stripping an interface until it becomes empty. It means every element earns its place. Keep primary features close, reduce competing choices, use clear wording, and establish hierarchy through layout, grouping, and recognizable controls. Make secondary functionality discoverable rather than permanently visible by default.

**Agent questions:** Can anything be removed, grouped, or progressively disclosed without harming task completion? Is the next step clear?

### 4.7 Craft — care about every detail

Quality is the sum of precision in visuals, interactions, motion, wording, sound, responsiveness, and implementation. Prototype, test in realistic conditions, iterate, and maintain the product after release. Correct spacing alone is not craft if states, edge cases, or performance are broken.

**Agent questions:** Are all states designed? Does the interface feel responsive? Does the design survive real data, long labels, errors, resizing, and repeated use?

### 4.8 Delight — make it human

Design for the appropriate emotion: calm, confidence, focus, energy, playfulness, or another product-relevant feeling. Make interactions satisfying, but never let animation or ornament block the task. Delight arises from a coherent end-to-end experience, not from adding decoration to each control.

**Agent questions:** Does the detail improve comprehension, feedback, or emotional quality—or is it just visual noise?

Source: [HIG Design principles](https://developer.apple.com/design/human-interface-guidelines/design-principles/). Apple's page describes the principles as tools to weigh competing priorities; do not treat them as a rigid sequence or claim one always outranks the others.

## 5. Liquid Glass: concept and visual grammar

### 5.1 What it is

Apple describes Liquid Glass as a dynamic digital material that combines optical properties associated with glass with fluid behavior. The official WWDC session explains it as a digital “meta-material” that dynamically bends, shapes, and concentrates light rather than merely scattering it like earlier translucent materials. It combines material appearance and responsive motion as one system.

This distinction is essential: a blurred translucent rectangle with a border is, at best, a web approximation of one aspect of Liquid Glass—not a full recreation of the native material.

### 5.2 Optical and physical cues

The official design session discusses these interacting properties:

- **Lensing/refraction:** the surface visually bends or concentrates light and subtly distorts the environment around the edge, communicating material presence and layering.
- **Transparency:** content remains visible beneath the functional surface; transparency should not undermine labels, icons, or control state.
- **Adaptive tint and dynamic range:** the surface adjusts against the content behind it to maintain legibility while showing as much context as possible.
- **Highlights:** environmental light and geometry define the shape; highlight placement is not simply a permanent white outline.
- **Shadows:** separation changes with what lies behind the element. Shadows can become stronger over text and less prominent over flat, light backgrounds.
- **Interaction illumination:** contact or activation can create a glow or energetic response beginning around the point of interaction and spreading through nearby glass elements.
- **Morphing and material continuity:** adjacent or changing controls can combine, change shape, or transition while preserving the feeling of a coherent floating functional plane.
- **Context-aware surface character:** larger glass surfaces can feel more substantial, with stronger shadow, lensing, and softer light scattering than small controls.
- **Focus adaptation:** when a window loses focus on Mac or iPad, Liquid Glass can visually recede.

Do not implement these as independent visual tricks. Apple's description emphasizes that material, light, shadow, adaptation, and movement work together.

### 5.3 Two layers: content and controls

**Apple guidance:** Liquid Glass is primarily for the functional layer—navigation and controls floating above the content layer. The content remains the focus. Standard materials and effects distinguish regions inside content.

Recommended mapping:

| UI element | Preferred treatment | Reason |
|---|---|---|
| Main content canvas, document, map, dashboard, table, or list | Content-layer surface; standard material or solid surface when separation is needed | Prevents content from competing with controls |
| Navigation bar, toolbar, tab bar, or sidebar | Native Liquid Glass where the platform supports it | Defines a functional plane above content |
| Important floating action control | Liquid Glass only when its role and placement justify it | Emphasizes a primary interaction without glass everywhere |
| Slider/toggle or similarly transient interactive control inside content | Let a native control adopt its system interaction appearance; web approximation may emphasize it on activation | Interaction state, not a permanently glassy content surface |
| Data card or table row | Usually content surface, not Liquid Glass | Avoids confusing content hierarchy |
| Popover/menu/sheet | Follow the platform's system presentation/material behavior; preserve the source-action relationship | Keeps the interaction grounded in context |

### 5.4 Regular and Clear variants

Apple's Materials guidance and WWDC session identify two Liquid Glass variants. They serve different purposes and should not be mixed within the same design treatment.

**Regular — default choice**

- Most versatile and the variant to use most often for custom glass elements.
- Adaptive: changes its appearance according to context to protect legibility.
- Intended to work across different sizes and backgrounds.
- Supports foreground content that automatically adapts for contrast in native implementations.

**Clear — restricted choice**

- Permanently more transparent and does not have the same adaptive behavior as Regular.
- Lets visually rich media below show through more prominently.
- Requires a dimming layer to maintain readable labels and symbols; localized dimming may help when the glass element occupies a small area.
- Apple says to use it only when all three conditions are true: (1) it sits over media-rich content; (2) adding a dimming layer will not harm the content experience; and (3) the foreground content is bold and bright.
- Do not treat Clear as a general-purpose transparent-panel setting.

For a web replica, name the styles `regular-like` and `clear-like` internally if that helps avoid implying parity with the native material. If exact visual fidelity is required, test on the intended reference device and document the residual differences.

### 5.5 When to use—and not use—glass

Use the material when it clarifies a control's functional role, separates navigation from content, or creates a small set of important floating controls.

Do not use it:

- On every card, table, list, form field, or content panel.
- As a general app background or as a substitute for layout hierarchy.
- On stacked surfaces where both layers use glass (“glass on glass”).
- As a background for every colorful component.
- As an excuse to lower text contrast or hide boundaries.
- To create visual novelty without explaining function.

For foreground content over a glass surface, avoid applying the same glass material to the foreground element and its parent. Apple recommends using fills, transparency, and vibrancy to make an overlay feel integrated into the material instead.

### 5.6 Color and tint

- Let contextual content influence the material rather than hardcoding one static glass color for every environment.
- Use tint selectively to emphasize a primary or functionally distinct action.
- Do not tint every control. If every element is emphasized, no element is emphasized.
- Put broad brand color into the content layer when that is more appropriate than tinting every glass control.
- Ensure symbols and labels retain adequate contrast in light, dark, and increased-contrast contexts.
- Native system colors can adapt to appearance and accessibility settings. A web build needs a deliberate equivalent strategy rather than a single set of hard-coded values.

### 5.7 Shape and concentric geometry

The new design system emphasizes forms that relate to the rounded geometry of Apple hardware. Concentricity means that nested shapes align around a shared center and their corner radii relate mathematically to the parent shape and padding. The WWDC session distinguishes:

- **Fixed-radius shapes:** keep a constant corner radius.
- **Capsules:** use a radius equal to half the container height.
- **Concentric shapes:** derive the inner radius from the parent radius and intervening padding.

Use concentric geometry for nested containers where the visual relationship calls for it. Avoid corners that look pinched or flared. Use a fallback radius when a component must work both inside a parent container and as a standalone component. Keep margins near device/window edges so controls do not feel cramped.

Platform nuance: capsules are common and useful for emphasis in touch interfaces, while dense macOS layouts still benefit from compact rounded rectangles for smaller controls; larger macOS controls can use capsule forms. Do not apply one shape rule blindly to every platform and density.

### 5.8 Motion and state changes

Apple integrates motion into the definition of the material. Native Liquid Glass can illuminate, flex, morph, appear through changes in lensing rather than a generic fade, and respond differently to input modes. These behaviors come from the native material system.

For web implementations:

- Use movement to communicate response, hierarchy, source/target relationships, and state—not to decorate idle screens.
- Keep press, focus, hover, active, selected, disabled, loading, success, and error states consistent with the action semantics.
- Favor brief, coherent transitions tied to the activating control; a menu should appear related to its trigger instead of arriving from an unrelated region.
- Use pointer hover subtly. Do not copy touch-focused elastic behavior at full intensity for mouse/trackpad interaction.
- Honor reduced-motion settings and avoid large parallax, perpetual motion, or strong spring effects that are unnecessary to the task.
- Do not claim that CSS transitions reproduce the native light simulation or lensing.

### 5.9 Scroll-edge effects and edge-to-edge content

Apple's current HIG treats scroll-edge effects as functional—not decorative. They create a transition between scrolling content and floating UI, often replacing a hard divider with adaptive blur/dimming so the toolbar or pinned controls remain legible.

Rules:

- Apply a scroll-edge effect only when scrollable content moves behind floating interface elements.
- Prefer the platform's automatic behavior when available; Apple says to test custom/soft styles carefully for legibility.
- Use a harder separation where pinned accessory rows or table headings need clear separation from scrolling content.
- Use one scroll-edge effect per scroll view; in split layouts, keep corresponding effects aligned.
- Extend full-screen backgrounds and relevant content to window/screen edges beneath floating controls where appropriate.
- If imagery does not naturally extend under a sidebar/inspector, native Apple APIs can create a background extension. A web approximation can mirror/blur nearby image content but must not cover important content or be mistaken for a real image extension.

## 6. HIG foundations and cross-cutting design requirements

### 6.1 Accessibility and inclusion

Apple describes accessible UI as intuitive, perceivable, and adaptable. Information must not depend on one sense or one method of input; interfaces should work with system accessibility features and support personalization.

Baseline requirements for an AI agent:

- Use adequate foreground/background contrast; Apple references WCAG and APCA tools, and its HIG pages contain context-specific contrast guidance. Do not reduce accessibility to checking colors in a design screenshot alone.
- Never communicate status or selection through color alone. Pair color with labels, shape, iconography, text, or another clear signal.
- Support text resizing. Apple says ideally to allow text enlargement of at least 200% (140% for watchOS apps) and provides platform-specific recommended defaults and minimums for system-defined styles. Responsive web text should reflow rather than clip when enlarged.
- Give controls a large, reliable activation area. The HIG Buttons page gives a general target of at least 44 × 44 pt and 60 × 60 pt in visionOS. For web, map this to CSS pixels carefully and validate touch targets under the actual platform/browser scaling; do not assert identical unit semantics.
- Ensure names, roles, values, state changes, focus order, and error messages are programmatically accessible.
- Preserve keyboard operation, visible focus, logical reading order, and usable screen-reader descriptions.
- Respect reduced motion; reduce fast, repetitive, zooming, scaling, peripheral, and depth-changing motion when requested. Replace movement with fades when appropriate and avoid animated blur transitions where they could cause discomfort.
- Test reduced transparency and increased-contrast modes. Apple's Liquid Glass automatically changes native material behavior for these system settings; a web page needs explicit accessible alternatives.
- Do not rely on hover alone for actions or help.
- Avoid flashing, blinking, or fast-moving decoration. Video-capable interfaces should consider relevant system settings such as Dim Flashing Lights where applicable.
- Consider simplified modes such as Assistive Access where relevant to a native Apple app; for complex web flows, reduce clutter and break tasks into focused steps.

Sources: [HIG Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility), [HIG Buttons](https://developer.apple.com/design/human-interface-guidelines/buttons), [HIG Motion](https://developer.apple.com/design/human-interface-guidelines/motion), [HIG Color](https://developer.apple.com/design/human-interface-guidelines/color).

### 6.2 Color

- Use color to communicate intent, brand, hierarchy, status, and feedback—not as arbitrary decoration.
- Assign consistent semantic meaning to colors. If a brand color indicates an interactive element, do not use the same treatment indiscriminately for noninteractive text.
- Prefer semantic/system colors in native apps because they adapt to appearance and accessibility settings.
- If using custom colors, define tested light, dark, and increased-contrast variants.
- Avoid relying on color alone to distinguish objects, status, or interactive affordances.
- Test the palette under different lighting, displays, and backgrounds. Visual perception may differ with ambient light, display capabilities, and (in spatial environments) reflected colors from the surroundings.
- Use vibrant/legible foreground colors over materials; avoid low-contrast gray labels disappearing against translucent surfaces.

### 6.3 Dark Mode and appearance adaptation

- Respect the system appearance by default. Apple advises against unnecessary app-specific appearance controls that duplicate the system setting.
- Dark Mode colors are not simply inverted Light Mode values. Backgrounds, text, icons, dividers, images, and elevations need deliberate variants.
- Use semantic colors or paired custom variants; avoid hard-coded values that fail when the appearance changes.
- Test Light, Dark, Increased Contrast, and Reduced Transparency independently and in combination.
- Check images with white backgrounds, transparent assets, icons, and labels for glare or lost detail on dark surfaces.
- In native iOS/iPadOS dark interfaces, base and elevated backgrounds help establish depth; prefer system surfaces where possible so elevation remains consistent.
- Platform support differs. In the reviewed HIG, Dark Mode is not supported in visionOS or watchOS; do not assume every appearance system is universal across all Apple platforms.

### 6.4 Layout, visual hierarchy, and responsive composition

- Group related items with whitespace, shape, material, color, and/or separators; preserve a clear distinction between controls and content.
- Give essential content enough space. Move secondary details or actions into another view or progressive disclosure where that preserves task efficiency.
- Extend full-bleed media/backgrounds where suitable; account for floating sidebars, tab bars, and toolbars instead of treating them as occupying the same plane as content.
- Put important content near the beginning of reading order, accounting for the current language direction.
- Keep alignment consistent to improve scanning and show relationships.
- Use progressive disclosure for secondary complexity rather than showing every option at once.
- Use adaptive layouts and re-evaluate navigation when the available window width changes.
- Avoid fixed-size web containers that clip important content at small widths or at 200% text scaling.
- On Mac, avoid putting critical actions or information where they can be hidden below the bottom edge of a moved window.
- Do not assume TV layouts adapt like iPhone layouts; HIG notes tvOS apps can show the same interface across TV sizes.

### 6.5 Typography and writing

- Use a clear hierarchy of type roles: large title, section heading, body, secondary/supporting text, and compact metadata where the platform permits.
- Prefer platform-native text styles in native apps; support Dynamic Type and avoid treating font size as a fixed pixel constant.
- In web translations, use scalable units, sensible line-height, and responsive line lengths; keep text content readable if system text is enlarged.
- Avoid thin weights at small sizes; Apple accessibility guidance explicitly notes that weight can affect readability.
- Bolder, left-aligned typography is used by the refreshed system in some high-importance moments such as alerts and onboarding; do not extrapolate that to a universal rule that every string must be bold or left-aligned.
- Use action-oriented, concise labels. Prefer direct verbs for buttons and links; avoid vague “Click here” labels and overly playful text when clarity matters.
- Maintain consistent language patterns throughout the product. Use neutral, specific copy for alerts and errors.
- Keep labels short enough to scan, but don't shorten them so far that their meanings become ambiguous.

### 6.6 Icons, SF Symbols, and app icons

**Interface symbols**

- Prefer familiar, standard iconography for common actions, with a consistent mapping between icon and meaning.
- SF Symbols is designed to align with San Francisco across weights and sizes. Availability of individual symbols/features depends on the OS target.
- Do not use symbols in app icons, logos, or confusingly similar trademarked roles in violation of the SF Symbols terms.
- A symbol should clarify or compact a known action; use text when an icon is ambiguous.
- For RTL interfaces, use directional/localized symbol variants or explicitly mirror icons whose meaning depends on reading direction; do not flip universal symbols indiscriminately.

**App icons**

- Keep the core concept simple, memorable, and visually consistent across platform variations.
- Use appropriately sized, unmasked layers so the system can apply masks, shadows, and specular effects. Pre-masking can degrade the result.
- Prefer a small set of filled, overlapping forms and a simple background rather than excessive detail, photographic imagery, or replicated UI.
- Keep core identity consistent across default, dark, clear, and tinted appearance variants where supported.
- Use Icon Composer and current platform production templates when creating modern layered icons; don't make up the exact platform icon mask.
- Current sizes and output forms vary by platform. Use the latest HIG and template for exact production dimensions; do not generalize one platform's specification to all.

### 6.7 Images and imagery

- Choose an appropriate resolution/scale for the platform and display density. A point is not universally equal to one physical pixel.
- Include color profiles; test assets on real devices and different backgrounds.
- Apple’s HIG recommends file formats by asset type (for example, PNG for raster work, JPEG or HEIC for photos, and PDF/SVG for scalable flat artwork), but the correct choice depends on delivery and platform requirements.
- Ensure text over images remains legible. Use a clear separation layer where needed rather than letting the image destroy contrast.
- For rich edge-to-edge content behind floating controls, ensure important subjects remain visible and do not let sidebars or toolbars obscure key information.
- For tvOS layered artwork, keep layers simple, ensure text is in the foreground when it must remain readable, and preserve safe areas for focus-induced cropping/parallax.

### 6.8 Motion and feedback

- Motion should communicate cause/effect, state, spatial relationships, and progress.
- Prefer clear feedback after meaningful actions, and match the interruption level to the importance of the event.
- Avoid alerts for routine, reversible actions; reserve interruptive alerts for critical information, risky actions, or irreversible consequences.
- Use determinate progress when task progress can be measured; use indeterminate activity only when it cannot.
- Respect reduced motion and avoid continuous decoration.
- Keep transitions attached to the control or content relationship that causes them.
- Audio and haptic feedback should use platform conventions; do not add redundant signals to every UI change.

### 6.9 Right-to-left and localization

- Support `dir="rtl"` and locale-aware layout rather than hardcoding left/right assumptions.
- Use logical directions (`inline-start`, `inline-end`, `margin-inline`, `padding-inline`) instead of physical `left` and `right` for general layout.
- Align text to reading direction where appropriate; preserve the orientation of media and non-directional objects.
- Flip directional navigation and reading icons when needed, but do not flip logos, photographs, maps, or icons whose concept depends on their orientation.
- Test mixed-script text, numbers, currency, dates, and mathematical symbols. Apple's native frameworks automate many direction changes; HTML implementations must handle these deliberately.

### 6.10 Privacy and trust

- Give a clear, context-specific reason before requesting sensitive permission.
- Collect and display only information needed for the task.
- Avoid sensitive or confidential data in notifications or incidental surfaces.
- Make security, session status, data access, and high-impact actions clear when they matter to the user's decision.
- Do not use visual polish to conceal uncertainty or risk.

## 7. Component and interaction guidance

The HIG's component pages are context-specific. The following summaries are a practical cross-component rule set; use the exact linked page for platform-specific anatomy and API details.

### 7.1 Navigation bars and toolbars

- A toolbar provides access to common commands, controls, navigation, and search; a tab bar navigates between top-level areas.
- Group related toolbar items by function and frequency. Avoid crowding; move secondary commands into a More menu when appropriate.
- Use concise titles that identify the current view or document rather than repeating the app name.
- Prefer familiar system Back and Close controls and their standard symbols.
- Place controls in predictable leading, center, and trailing groupings; preserve the separation of a primary action from secondary actions.
- Under Liquid Glass, hierarchy should come from layout and grouping rather than redundant button borders/backgrounds.
- If items are grouped through the platform's supported grouping mechanism, native system styling can preserve their spatial relation. Avoid grouping a text control and a neighboring icon so tightly that they look like one unrelated combined control.
- On iOS, make the main toolbar contain only the most important actions; use More for secondary ones. Large titles can transition to compact titles as the content scrolls.

Source: [Toolbars](https://developer.apple.com/design/human-interface-guidelines/toolbars).

### 7.2 Tab bars and sidebars

- Tab bars represent top-level sections, not one-off actions. Keep them available during normal navigation and avoid hiding/overflowing frequently used destinations.
- Keep the number of tabs focused; the HIG recommends considering a sidebar/adaptable tab style for complex structures. A default of five or fewer customizable tabs helps preserve continuity across compact and regular layouts when applicable.
- Search can have a dedicated tab/area when discovery is a major app function; do not place screen-specific actions such as a contextual checkout command in the persistent tab bar.
- A sidebar is useful for broad areas, folders, playlists, and hierarchies but costs significant space. Consider a tab bar when space is limited.
- If the hierarchy is deep, keep the sidebar generally to two levels and use a split view/content list for deeper navigation.
- Group hierarchy with disclosure controls, offer hide/show where appropriate, and use concise labels.
- Extend visually rich content beneath floating sidebars or use the native background-extension effect where available. Adapt sidebar/tab-bar presentation to width and platform.
- Use selected-state highlighting consistently so people understand where they are.

Sources: [Tab bars](https://developer.apple.com/design/human-interface-guidelines/tab-bars), [Sidebars](https://developer.apple.com/design/human-interface-guidelines/sidebars), [Split views](https://developer.apple.com/design/human-interface-guidelines/split-views).

### 7.3 Buttons

- A button initiates an action. Make its style, content, and role legible.
- Use a prominent style for the most likely action; do not make every action equally prominent.
- Use a recognizable symbol, text label, or both. Start labels with verbs when that improves clarity.
- Provide adequate hit areas; Apple gives a general HIG target of 44 × 44 pt (60 × 60 pt in visionOS).
- Give custom buttons a visible press state. Include hover/focus feedback when relevant to pointer and keyboard input.
- Prefer familiar capsule/circular forms where they fit platform conventions; choose shapes and sizes appropriate to density.
- In native Liquid Glass contexts, a button on a glass window may use a thin material, while a button floating in space may use glass. These are native context rules—not a license to apply glass indiscriminately on the web.
- Do not create a white-filled button with black text/icon if that appearance would be confused with a system-defined toggled state.

Source: [Buttons](https://developer.apple.com/design/human-interface-guidelines/buttons).

### 7.4 Menus and context menus

- Menus expose a related set of commands without crowding the main UI. Group and label commands logically; use familiar action icons.
- A pull-down menu can expose actions related to its trigger; a pop-up button typically presents a flat list of mutually exclusive choices/states. Do not conflate these patterns.
- Context menus should contain commands relevant to the selected item and current context; avoid using them as a dumping ground for rare advanced features.
- Hidden context-menu commands should also be available through another discoverable path when the action is important.
- Do not duplicate an edit menu and context menu for the same item where the platform guidance warns this can confuse intent.
- Use a menu title only when it clarifies the scope, such as the number of selected items affected.
- Use keyboard, pointer, touch, and screen-reader conventions appropriate to the platform.

Sources: [Menus](https://developer.apple.com/design/human-interface-guidelines/menus), [Context menus](https://developer.apple.com/design/human-interface-guidelines/context-menus), [Pull-down buttons](https://developer.apple.com/design/human-interface-guidelines/pull-down-buttons), [Pop-up buttons](https://developer.apple.com/design/human-interface-guidelines/pop-up-buttons).

### 7.5 Popovers and sheets

**Popovers** are transient, anchored surfaces for a small amount of related information or functionality. Keep them appropriately sized and visually tied to the control that opens them. Avoid multiple/cascading popovers and do not layer arbitrary views over them. Save user changes when a nonmodal popover closes automatically. In compact views, use an appropriate full-screen or sheet presentation rather than forcing a popover into insufficient space.

**Sheets** support scoped tasks connected to the current context. Use them for focused data entry, selection, or short workflows. If the task is prolonged or complex, consider a full-screen experience, separate window, or another platform-appropriate structure. Display one sheet at a time from the main interface; dismissal should return people to the parent context. Native role/anchor relationships can connect a sheet or action surface to its trigger.

Sources: [Popovers](https://developer.apple.com/design/human-interface-guidelines/popovers), [Sheets](https://developer.apple.com/design/human-interface-guidelines/sheets), [Modality](https://developer.apple.com/design/human-interface-guidelines/modality).

### 7.6 Alerts and feedback

- Alerts are for critical and often actionable information; they interrupt the current task.
- Use alerts sparingly. Don't use them merely to announce routine information or expected, reversible outcomes.
- Warn before an uncommon destructive action that is hard to undo; avoid redundant confirmation for expected actions when recovery is possible.
- Write a specific, direct title and concise explanatory text. Avoid generic error strings that don't convey what happened.
- Choose the number and order of actions according to platform conventions and consequence.
- Confirm significant completion when it meaningfully reassures the user; use inline feedback for less important outcomes.
- Match progress indicators to task certainty: determinate for measurable progress, indeterminate otherwise; remove them when work ends.

Sources: [Alerts](https://developer.apple.com/design/human-interface-guidelines/alerts), [Feedback](https://developer.apple.com/design/human-interface-guidelines/feedback), [Progress indicators](https://developer.apple.com/design/human-interface-guidelines/progress-indicators).

### 7.7 Search

- If search matters, make it prominent and easy to find. Prefer one clear global search location where appropriate, with local search for a clearly scoped collection where needed.
- Use placeholder copy to establish scope, a clear button to recover quickly, and suggestions/recent searches when genuinely useful.
- Prefer updating results as the person types when feasible.
- Rank results by relevance; simplify long result sets with categories or filters.
- Use scope bars/tokens for narrowing parameters, not as decoration.
- Place inline search near the list/content it affects; in a sidebar, make it clear that search filters the navigation structure. On iPad/Mac, keep the placement consistent where possible and handle window resizing.
- A dedicated Search tab/area is useful when search and discovery are central and require room for suggestions, recent items, and categories. Consider keyboard behavior before autofocus, particularly on iPad with a software keyboard.

Sources: [Search fields](https://developer.apple.com/design/human-interface-guidelines/search-fields), [Searching](https://developer.apple.com/design/human-interface-guidelines/searching).

### 7.8 Lists and tables

- Prefer rows and tables for scannable text/data; use collections for more image-heavy, varied-size content.
- Keep row text succinct. Use descriptive noun-based column headings without trailing punctuation, and preserve readability when columns resize or content truncates.
- Provide suitable feedback on selection. Keep a persistent selected row for hierarchical navigation; use transient selection/checkmarks for options where appropriate.
- Allow editing, reordering, selection, and column resize when they support the task and platform norms.
- Use sortable headers in suitable macOS tables; use outline views for genuinely hierarchical data.
- Do not glass the data table itself just because surrounding navigation is Liquid Glass.

Source: [Lists and tables](https://developer.apple.com/design/human-interface-guidelines/lists-and-tables).

### 7.9 Toggles, sliders, and segmented controls

- Use a toggle for two opposing persistent states, such as on/off. Use another component for choosing among multiple options or initiating a one-time action.
- A checkbox is often better when representing hierarchies or dependent settings; do not replace existing checkbox patterns with switches without a reason.
- Use sliders for continuous or bounded values. Keep minimum and maximum orientation familiar, and provide live feedback when it helps people see the result.
- Use segmented controls for a small set of closely related choices affecting the same object/view, with a clear selected state. Keep the control type consistent across segments and avoid too many segments. Apple's current guidance suggests around five to seven on wide interfaces and around five on iPhone as a practical ceiling.
- Prefer either text labels or images within a segmented control rather than mixing them without a reason.
- In native Liquid Glass interfaces, some controls can visually take on Liquid Glass while being interacted with; the visual emphasis should support direct manipulation, not leave all content controls permanently glassy.

Sources: [Toggles](https://developer.apple.com/design/human-interface-guidelines/toggles), [Sliders](https://developer.apple.com/design/human-interface-guidelines/sliders), [Segmented controls](https://developer.apple.com/design/human-interface-guidelines/segmented-controls).

### 7.10 Scroll views and drag-and-drop

- Support expected scroll gestures, keyboard shortcuts, indicators, and elastic behavior for the target platform.
- Make additional content discoverable. Partial content at an edge can communicate that a region scrolls.
- Avoid nested scroll views with the same orientation when they create competing gesture behavior.
- Use scroll-edge effects only where content passes under floating controls.
- For drag-and-drop, show a preview/drag representation, indicate valid and invalid destinations, provide continuous feedback, and communicate failures.
- Choose move vs copy behavior predictably. Provide a non-drag alternative, support undo where possible, and show progress for lengthy transfers.

Sources: [Scroll views](https://developer.apple.com/design/human-interface-guidelines/scroll-views), [Drag and drop](https://developer.apple.com/design/human-interface-guidelines/drag-and-drop).

### 7.11 Tooltips and contextual help

- Tooltips should identify the action of the specific control, not repeat its label or explain the entire workflow.
- Keep them brief. Apple's Offering Help guidance suggests a maximum of roughly 60–75 characters in many cases, recognizing that localization changes length.
- Use sentence case and direct, verb-led language where possible.
- Do not make a tooltip the only way to discover or operate an essential function, because touch users and some assistive-technology users may not have hover.
- Use contextual tips for simple features; longer multi-step tasks need a more suitable tutorial/help path.

Source: [Offering help](https://developer.apple.com/design/human-interface-guidelines/offering-help).

## 8. Platform adaptation

A shared design language should preserve familiar relationships without forcing each platform into identical layouts. Use the current platform-specific HIG section and design-resource kit rather than assuming one canonical breakpoint system.

### iOS

- Prioritize the task and content; limit visible controls and make secondary actions discoverable.
- Consider comfortable reach, familiar gestures, large titles where useful, and tab-based top-level navigation.
- Adapt to orientation, Dark Mode, Dynamic Type, and compact space.
- Liquid Glass can allow navigation controls to float above content; preserve the content/control distinction.

### iPadOS

- Use available width for split views, sidebars, collections, and richer multi-pane workflows when the task benefits.
- Support multitasking and window resizing; let sidebar/tab navigation adapt when appropriate.
- Keep toolbars, search, selection, pointer, keyboard, touch, and drag-and-drop coherent.
- Extend rich content behind floating navigation where useful.

### macOS

- Support movable/resizable windows, keyboard shortcuts, high-precision pointer input, menus, toolbar customization where suitable, and dense productivity layouts.
- Use a sidebar and split views for deep hierarchies; avoid hiding critical information below the window edge.
- Compact rounded-rectangle controls remain useful in dense inspector panels; capsule forms can emphasize larger actions.
- Support desktop tinting/appearance changes through adaptive surfaces when relevant.

### tvOS

- Design for remote/focus-based navigation, large-screen readability, and clear focus states.
- Do not assume a layout automatically responds to screen size like iPhone; test the relevant TV canvas.
- Keep layered artwork simple with safe zones when focus causes scale/parallax.

### watchOS

- Prioritize glanceable information and focused tasks; respect platform-specific constraints and supported appearance/accessibility features.
- Do not transplant dense iPad/Mac patterns to the watch.

### visionOS

- Use spatial layout and field-of-view awareness. Keep important content in a comfortable, centered viewing region and avoid distracting peripheral motion or high-contrast flicker.
- Larger interactive elements need larger targets; the HIG Buttons page gives 60 × 60 pt as a general button target for visionOS.
- Design depth, spatial relationships, and interaction through the expected eye/hand/pointer modalities; avoid merely floating ordinary 2D UI without considering comfort and orientation.

### Web implementation of an Apple-like system

- Build a responsive layout based on content needs and available width, not just device-name breakpoints.
- Treat iOS/iPadOS/macOS visual examples as related but not interchangeable.
- For desktop web applications, support keyboard, pointer, wheel/trackpad, focus rings, and high-density workflows in addition to touch.
- Use CSS logical properties and localization-aware components.
- Keep platform-inspired choices semantic and accessible even when the browser does not provide native Apple behavior.

## 9. Native implementation references and what they do

The following are native APIs/frameworks, not HTML/CSS dependencies. They are useful to understand the intended behavior and to ground platform-specific work.

- **SwiftUI** — declarative UI framework; standard views/controls adopt system appearance and behavior.
- **`glassEffect(_:in:)`** — adds Liquid Glass to a view. SwiftUI defaults to the Regular variant and a capsule shape unless configured otherwise. The effect is anchored to the view's bounds and includes material behind it plus foreground effects.
- **`GlassEffectContainer`** — combines multiple glass shapes and allows them to interact/morph; spacing affects when shapes begin to blend. It can also improve rendering efficiency by combining the effects.
- **`Glass`** — defines the glass style, including interactivity options.
- **Applying Liquid Glass to custom views** — key official implementation guide for custom effects, shape and transition behavior.
- **UIKit** — native iOS/iPadOS controls, visual-effect views, system navigation/presentations, and adaptation behavior.
- **`UIVisualEffectView` / `UIBlurEffect` / `UIVibrancyEffect`** — UIKit visual effects, blur, and vibrancy concepts; not identical synonyms for Liquid Glass.
- **`UIBackgroundExtensionView` / background extension API** — native guidance for extending an edge-to-edge content experience beneath sidebars/inspectors.
- **AppKit / `NSVisualEffectView` and `NSGlassEffectView` references** — native macOS material/window behaviors; check exact SDK availability and current API naming before implementation.
- **Animation and transitions** — use SwiftUI's animation/transition APIs to coordinate changes with interaction, but preserve reduced-motion settings and system behavior.
- **SF Symbols / Icon Composer** — official tools for symbols and layered app icons.

The official [Adopting Liquid Glass](https://developer.apple.com/documentation/TechnologyOverviews/adopting-liquid-glass) overview advises existing apps to build with the latest Xcode/SDK, inspect standard components first, and audit custom elements rather than rebuilding everything from scratch. Standard controls often adopt the new system appearance automatically.

## 10. Translating Liquid Glass to HTML/CSS/JavaScript

### 10.1 Constraint

Apple describes native framework behavior, not a drop-in web specification. CSS can approximate translucency, backdrop blur, tint, highlights, edge definition, and motion. It cannot by itself guarantee native adaptive refraction, system-managed material morphing, focus-dependent platform effects, haptic response, or automatic Apple accessibility adaptations.

A high-fidelity web translation should reproduce the **principle and visible result** while being honest about non-equivalence.

### 10.2 Suggested implementation architecture

Use explicit semantic layers rather than a single universal `.glass` class:

1. `app-canvas` — base content/background plane.
2. `content-surface` — cards, table, list, form, or document surfaces; solid or standard material-like treatment.
3. `navigation-layer` — primary floating toolbar/tab/sidebar surface; regular-like glass.
4. `transient-layer` — popover, menu, command surface, or sheet; own backdrop and appropriate shadow/dimming behavior.
5. `control-state-layer` — hover, focus, active, selected, disabled, error, and progress state signals.
6. `accessibility-override-layer` — reduced-transparency and increased-contrast modes, reduced motion, focus visibility, larger type.

Do not put glass styling on every descendant. Apply it to the surface that represents the functional object, then style its children with readable foreground tokens.

### 10.3 Semantic token model

These token names are **proposed web implementation tokens**, not Apple's official tokens. Values need to be calibrated against approved references and tested across browsers, background imagery, and text sizes.

```css
:root {
  color-scheme: light dark;
  --surface-canvas: #f5f5f7;
  --surface-content: #ffffff;
  --text-primary: #1d1d1f;
  --text-secondary: #62626a;
  --separator: rgb(60 60 67 / 0.20);
  --accent: #0a84ff;

  /* Web approximation only; not Apple-specified values. */
  --glass-fill: rgb(255 255 255 / 0.42);
  --glass-edge: rgb(255 255 255 / 0.46);
  --glass-highlight: rgb(255 255 255 / 0.50);
  --glass-shadow: 0 8px 28px rgb(0 0 0 / 0.12);
  --glass-blur: 22px;
  --glass-saturation: 150%;
  --surface-radius: 18px;
  --control-radius: 999px;
  --motion-fast: 120ms;
  --motion-standard: 200ms;
}

@media (prefers-color-scheme: dark) {
  :root {
    --surface-canvas: #111113;
    --surface-content: #1c1c1e;
    --text-primary: #f5f5f7;
    --text-secondary: #b0b0b8;
    --separator: rgb(235 235 245 / 0.20);
    --glass-fill: rgb(35 35 40 / 0.56);
    --glass-edge: rgb(255 255 255 / 0.18);
    --glass-highlight: rgb(255 255 255 / 0.18);
    --glass-shadow: 0 10px 30px rgb(0 0 0 / 0.34);
  }
}
```

These illustrative color values are not official Apple colors, not a guarantee of matching the native material, and not a substitute for contrast testing. A real project should define a complete semantic palette and verify it with the actual foreground content.

### 10.4 Minimal regular-like surface

```css
.glass-regular-like {
  position: relative;
  isolation: isolate;
  color: var(--text-primary);
  background: var(--glass-fill);
  border: 1px solid var(--glass-edge);
  border-radius: var(--surface-radius);
  box-shadow: var(--glass-shadow);
  -webkit-backdrop-filter: blur(var(--glass-blur)) saturate(var(--glass-saturation));
  backdrop-filter: blur(var(--glass-blur)) saturate(var(--glass-saturation));
}

.glass-regular-like::before {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: inherit;
  pointer-events: none;
  background: linear-gradient(
    145deg,
    var(--glass-highlight),
    transparent 42%,
    rgb(255 255 255 / 0.04)
  );
  opacity: 0.65;
}

/* Provide a legible fallback when backdrop filtering is unavailable. */
@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
  .glass-regular-like {
    background: var(--surface-content);
    border-color: var(--separator);
  }
}

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    scroll-behavior: auto !important;
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}

@media (prefers-contrast: more) {
  .glass-regular-like {
    border-width: 2px;
    box-shadow: none;
    background: var(--surface-content);
    -webkit-backdrop-filter: none;
    backdrop-filter: none;
  }
}

/* App-controlled class: there is no guarantee that a browser preference
   directly represents Apple's Reduce Transparency system setting. */
.reduce-transparency .glass-regular-like {
  background: var(--surface-content);
  -webkit-backdrop-filter: none;
  backdrop-filter: none;
  border-color: currentColor;
}
```

The gradient and shadow above are a starter approximation only. Avoid pronounced permanent outlines or shiny gradients if they make the material look like a generic glassmorphism card rather than a quiet functional layer. Use the smallest effect that preserves separation and readable content.

### 10.5 Clear-like treatment

Use this only over media-rich backgrounds and only after validating the underlying content and text:

```css
.glass-clear-like {
  background: rgb(245 245 250 / 0.16);
  border: 1px solid rgb(255 255 255 / 0.32);
  -webkit-backdrop-filter: blur(10px) saturate(165%);
  backdrop-filter: blur(10px) saturate(165%);
}

.media-dimming-layer {
  position: absolute;
  inset: 0;
  background: rgb(0 0 0 / 0.20);
  pointer-events: none;
}
```

This is not an official Apple recipe. The web agent must adjust dimming locally, test multiple media frames, and revert to a more opaque regular-like treatment if contrast is unstable.

### 10.6 Web implementation details and anti-patterns

- Do not fake lensing by applying strong distortion to text or essential controls. If using SVG filters for edge distortion, keep the effect subtle, inexpensive, and isolated to a surface border.
- Do not use large blur over a noisy video/background if it makes contrast unpredictable or harms performance.
- Do not make a whole app glassy. Put important content on dependable content surfaces.
- Avoid glass-on-glass stacking and nested translucent panels.
- Do not tint every toolbar item. Emphasize the primary action with the accent and use neutral controls elsewhere.
- Create explicit fallback surfaces for browsers without `backdrop-filter` support.
- Test text and icons while content scrolls behind the glass; an attractive static screenshot does not prove readability across a live video or scroll.
- Keep focus-visible outlines independent from hover/blur styling. Do not remove keyboard focus indication to make the UI look cleaner.
- Provide reduced-transparency behavior as an app setting or user preference if system setting parity is not available. Do not claim `prefers-contrast` is equivalent to every Apple accessibility setting.
- Use semantic HTML and accessible names; do not use a decorative `div` as a button.
- Make all state changes visible through text/status/shape/icon, not just tint.
- Avoid animating every interaction. Prioritize feedback, continuity, and reduced-motion support.
- Maintain responsive and RTL behavior with logical CSS properties.

## 11. AI agent operating protocol

A design agent using this reference should follow this sequence for each target screen/component.

### Step 1 — establish context

Extract target platform, OS/version if known, viewport/window range, input modes, locale/direction, appearance, accessibility requirements, user task, content type, and any existing design-system constraints. Ask no unnecessary question if the supplied context already answers it; instead, record explicit assumptions.

### Step 2 — classify interface layers

Label each element as one of: content, standard content surface, functional navigation/control surface, transient interaction, or accessibility/state layer. Explain each Liquid Glass choice. If the element is content, default to no Liquid Glass.

### Step 3 — choose the platform pattern

Use the correct navigation/component pattern for the platform and task: tab bar vs sidebar, toolbar vs tab bar, menu vs popover vs sheet, toggle vs segmented control, table vs collection, and so on. Avoid using glass to disguise a pattern mismatch.

### Step 4 — select material behavior

For an eligible functional surface, prefer Regular-like as the default. Consider Clear-like only if all Apple conditions are met. Check the content behind it, foreground contrast, selected states, shadow/edge, and whether another glass surface is stacked beneath/above it.

### Step 5 — define states

For every interactive control, enumerate default, hover/pointer if relevant, keyboard focus, pressed/active, selected, disabled, loading, success, error, and relevant empty/offline states. Not every control needs every state, but each omission should be reasoned.

### Step 6 — implement semantic tokens and geometry

Use semantic variables for color/material/shape/motion. Choose concentric radii for nested surfaces and adapt spacing/density to platform and width. Mark guessed values as project-specific tokens, not Apple tokens.

### Step 7 — add motion only where it explains

Tie transition origin to the initiating control; use state change and spatial continuity to clarify relation. Apply reduced-motion alternatives. Use lower-amplitude pointer feedback than touch feedback.

### Step 8 — run accessibility and adaptation checks

Test contrast over representative backgrounds, text enlargement/reflow, keyboard-only operation, focus visibility, screen-reader labels, RTL, light/dark appearances, increased contrast, reduced motion, reduced transparency fallback, narrow and wide layout, and failed/unavailable states.

### Step 9 — validate against references

Compare rendered screenshots with the approved target at the same viewport/device dimensions. Inspect geometry, typography, spacing, icon stroke/size, surface opacity, blur, tint, edge/highlight, shadows, state feedback, scroll behavior, and reduced-motion/contrast variants. Record deviations instead of silently claiming exact parity.

### Step 10 — deliver evidence

Provide a concise implementation report with: design assumptions; key HIG/Glass decisions; source links; what is native vs approximated; accessibility cases tested; unresolved differences; and the exact file/module names changed. Do not claim untested behavior.

## 12. Validation checklist

### Design hierarchy

- [ ] Content is the primary visual focus.
- [ ] Liquid Glass is limited to justified navigation/control surfaces.
- [ ] There is no accidental glass-on-glass stacking.
- [ ] Content cards, tables, lists, and forms have dependable surfaces.
- [ ] Primary vs secondary actions are evident without tinting everything.
- [ ] Controls and content remain visually distinct while scrolling.

### Liquid Glass approximation

- [ ] Regular-like behavior is the default for eligible controls.
- [ ] Clear-like is used only over media-rich content and passes Apple’s three conditions.
- [ ] Foreground text/icon contrast holds over representative content states.
- [ ] Borders, shadow, highlights, blur, and tint are restrained and cohesive.
- [ ] Menu/popover transitions preserve the triggering relationship.
- [ ] Fallback styling exists when backdrop filters are unsupported.
- [ ] The UI does not claim native refraction, dynamic tint, morphing, or haptics if those are not implemented.

### Accessibility

- [ ] Contrast checked for normal/hover/selected/disabled states and light/dark appearances.
- [ ] More contrast can be provided without relying on blur or subtle shadows.
- [ ] Text can enlarge substantially (target at least 200% on general apps; use the platform-specific HIG target where relevant) without clipping or losing actions.
- [ ] Controls have adequate target areas and accessible names/roles/states.
- [ ] Keyboard/focus operation works; focus is visible.
- [ ] Color is not the only signal for status or selection.
- [ ] Reduced motion is honored.
- [ ] Reduced-transparency alternative is available where practical.
- [ ] RTL and mixed-script content have been tested.

### Layout and component behavior

- [ ] Breakpoints reflect content needs rather than device labels only.
- [ ] Navigation changes adapt to available width without losing user context.
- [ ] Toolbars are not overcrowded; secondary actions have a discoverable path.
- [ ] Tab bars navigate top-level areas rather than trigger contextual actions.
- [ ] Sheets/popovers are used for suitable task scope and size.
- [ ] Alerts are rare, specific, actionable, and proportionate.
- [ ] Lists/tables remain scannable under real data and resizing.
- [ ] Scroll-edge effects are present only when floating UI overlaps scrolling content.
- [ ] Empty, loading, error, success, offline, and partial-failure states are designed.

### Quality and maintenance

- [ ] Latest official source versions have been consulted for exact platform rules.
- [ ] CSS values are documented as project tokens, not incorrectly attributed to Apple.
- [ ] The comparison uses the same viewport, scale, and background context as the reference.
- [ ] Performance is acceptable under live content/video and reduced-power conditions.
- [ ] Discrepancies and unverified assumptions are recorded in the delivery report.

## 13. Official resource index from the uploaded file

Every unique URL from the uploaded Markdown index is represented in the companion JSON registry. The index was reviewed in full, and the most relevant Apple pages/sessions were additionally searched or read through Apple's indexed content. Some Apple documentation pages render a JavaScript-only shell to text-based retrieval; the corresponding indexed page content and official WWDC transcripts were used where available. **A registry entry marked “listed only” is a preserved source lead, not a claim that its full page text was deeply audited.**

### Primary sources

- [Liquid Glass — Technology Overview](https://developer.apple.com/documentation/technologyoverviews/liquid-glass)
- [Human Interface Guidelines](https://developer.apple.com/design/human-interface-guidelines)
- [Apple Developer Design hub](https://developer.apple.com/design/)
- [HIG Design principles](https://developer.apple.com/design/human-interface-guidelines/design-principles/)
- [HIG Materials](https://developer.apple.com/design/human-interface-guidelines/materials)
- [Adopting Liquid Glass](https://developer.apple.com/documentation/TechnologyOverviews/adopting-liquid-glass)
- [Meet Liquid Glass — WWDC25](https://developer.apple.com/videos/play/wwdc2025/219/)
- [Get to know the new design system — WWDC25](https://developer.apple.com/videos/play/wwdc2025/356/)
- [Build a SwiftUI app with the new design — WWDC25](https://developer.apple.com/videos/play/wwdc2025/323/)
- [Build a UIKit app with the new design — WWDC25](https://developer.apple.com/videos/play/wwdc2025/284/)

### Official implementation, references, and tools

- [Applying Liquid Glass to custom views](https://developer.apple.com/documentation/swiftui/applying-liquid-glass-to-custom-views)
- [`glassEffect(_:in:)`](https://developer.apple.com/documentation/swiftui/view/glasseffect(_:in:))
- [`Glass`](https://developer.apple.com/documentation/swiftui/glass)
- [`GlassEffectContainer`](https://developer.apple.com/documentation/swiftui/glasseffectcontainer)
- [`Material`](https://developer.apple.com/documentation/swiftui/material)
- [UIKit](https://developer.apple.com/documentation/uikit)
- [`UIVisualEffectView`](https://developer.apple.com/documentation/uikit/uivisualeffectview)
- [`UIBlurEffect`](https://developer.apple.com/documentation/uikit/uiblureffect)
- [`UIVibrancyEffect`](https://developer.apple.com/documentation/uikit/uivibrancyeffect)
- [AppKit](https://developer.apple.com/documentation/appkit)
- [`NSGlassEffectView` reference supplied in the index](https://developer.apple.com/documentation/appkit/nsglasseffectview) — verify current SDK availability/name before implementing.
- [SwiftUI](https://developer.apple.com/documentation/swiftui)
- [SwiftUI animation](https://developer.apple.com/documentation/swiftui/animation)
- [SwiftUI transitions](https://developer.apple.com/documentation/swiftui/transition)
- [SF Symbols](https://developer.apple.com/sf-symbols/)
- [SF Symbols documentation](https://developer.apple.com/documentation/sf-symbols)
- [Icon Composer](https://developer.apple.com/documentation/iconcomposer)
- [Apple Design Resources](https://developer.apple.com/design/resources/)
- [Apple Developer Downloads](https://developer.apple.com/download/)
- [Apple Design Awards](https://developer.apple.com/design/awards/)
- [Developer documentation index](https://developer.apple.com/documentation/)
- [Apple sample-code/technology index](https://developer.apple.com/documentation/technologies)

### WWDC sessions from the supplied index

- [Meet Liquid Glass — WWDC25, session 219](https://developer.apple.com/videos/play/wwdc2025/219/)
- [Get to know the new design system — WWDC25, session 356](https://developer.apple.com/videos/play/wwdc2025/356/)
- [Build a SwiftUI app with the new design — WWDC25, session 323](https://developer.apple.com/videos/play/wwdc2025/323/)
- [Build a UIKit app with the new design — WWDC25, session 284](https://developer.apple.com/videos/play/wwdc2025/284/)
- [Build an AppKit app with the new design — WWDC25, session 310](https://developer.apple.com/videos/play/wwdc2025/310/)
- [What's New in UIKit — WWDC25, session 243](https://developer.apple.com/videos/play/wwdc2025/243/)
- [WWDC25 session directory](https://developer.apple.com/videos/wwdc2025/)
- [All Apple Developer videos](https://developer.apple.com/videos/)

### HIG foundation and component pages in the supplied index

- [Designing for iOS](https://developer.apple.com/design/human-interface-guidelines/designing-for-ios)
- [Foundations](https://developer.apple.com/design/human-interface-guidelines/foundations)
- [Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility)
- [Color](https://developer.apple.com/design/human-interface-guidelines/color)
- [Dark Mode](https://developer.apple.com/design/human-interface-guidelines/dark-mode)
- [Materials](https://developer.apple.com/design/human-interface-guidelines/materials)
- [Layout](https://developer.apple.com/design/human-interface-guidelines/layout)
- [Typography](https://developer.apple.com/design/human-interface-guidelines/typography)
- [Icons](https://developer.apple.com/design/human-interface-guidelines/icons)
- [Images](https://developer.apple.com/design/human-interface-guidelines/images)
- [Motion](https://developer.apple.com/design/human-interface-guidelines/motion)
- [Right to left](https://developer.apple.com/design/human-interface-guidelines/right-to-left)
- [Spatial layout](https://developer.apple.com/design/human-interface-guidelines/spatial-layout)
- [Tab bars](https://developer.apple.com/design/human-interface-guidelines/tab-bars)
- [Toolbars](https://developer.apple.com/design/human-interface-guidelines/toolbars)
- [Sidebars](https://developer.apple.com/design/human-interface-guidelines/sidebars)
- [Navigation bars](https://developer.apple.com/design/human-interface-guidelines/navigation-bars)
- [Search fields](https://developer.apple.com/design/human-interface-guidelines/search-fields)
- [Buttons](https://developer.apple.com/design/human-interface-guidelines/buttons)
- [Menus](https://developer.apple.com/design/human-interface-guidelines/menus)
- [Popovers](https://developer.apple.com/design/human-interface-guidelines/popovers)
- [Sheets](https://developer.apple.com/design/human-interface-guidelines/sheets)
- [Alerts](https://developer.apple.com/design/human-interface-guidelines/alerts)
- [Progress indicators](https://developer.apple.com/design/human-interface-guidelines/progress-indicators)
- [Segmented controls](https://developer.apple.com/design/human-interface-guidelines/segmented-controls)
- [Toggles](https://developer.apple.com/design/human-interface-guidelines/toggles)
- [Sliders](https://developer.apple.com/design/human-interface-guidelines/sliders)
- [Lists and tables](https://developer.apple.com/design/human-interface-guidelines/lists-and-tables)
- [Scroll views](https://developer.apple.com/design/human-interface-guidelines/scroll-views)
- [Drag and drop](https://developer.apple.com/design/human-interface-guidelines/drag-and-drop)
- [Context menus](https://developer.apple.com/design/human-interface-guidelines/context-menus)
- [Tooltips](https://developer.apple.com/design/human-interface-guidelines/tooltips)

### Additional current pages discovered during verification

- [HIG Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility)
- [HIG Color](https://developer.apple.com/design/human-interface-guidelines/color)
- [HIG Design principles](https://developer.apple.com/design/human-interface-guidelines/design-principles/)
- [HIG Searching](https://developer.apple.com/design/human-interface-guidelines/searching)
- [HIG Scroll views](https://developer.apple.com/design/human-interface-guidelines/scroll-views)
- [HIG Split views](https://developer.apple.com/design/human-interface-guidelines/split-views)
- [HIG SF Symbols](https://developer.apple.com/design/human-interface-guidelines/sf-symbols)
- [HIG Offering help](https://developer.apple.com/design/human-interface-guidelines/offering-help)
- [HIG Modality](https://developer.apple.com/design/human-interface-guidelines/modality)

## 14. Maintenance protocol

When this knowledge base is reused by an AI agent:

1. Recheck the relevant live Apple HIG/API page if the target OS/SDK has changed or if a component is central to the task.
2. Track `last_checked`, source type, platform applicability, and confidence for any new rule.
3. Do not overwrite a rule with a broad online summary when the official current page states otherwise.
4. Keep platform-specific differences explicit. A rule for iOS should not be copied into macOS, visionOS, tvOS, or web without checking applicability.
5. Treat numeric values in the web token sample as implementation suggestions; treat Apple-published numeric specifications only in the context and units Apple states.
6. Revalidate image, opacity, motion, and contrast decisions after changes to background media, data, theme, locale, size, or input mode.
7. Keep unresolved differences and unverified resource pages visible in the output report.

---

**Companion file:** [`apple_design_language_knowledge_base.json`](apple_design_language_knowledge_base.json) provides structured principles, material rules, design patterns, implementation constraints, validation checks, and a per-resource registry for an AI-driven design agent.
