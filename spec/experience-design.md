# WeatherPrism
## Experience Design and Visual Intelligence

### 1. Design ambition

WeatherPrism must not look like a conventional weather station website, an administrative dashboard, a Bootstrap application, a Grafana installation, or a generic AI-generated SaaS interface.

It should combine the best qualities of:

- Premium consumer weather applications and their intuitive visual communication.
- Professional meteorological instruments and their precision.
- Windy and similar applications with their interactive temporal exploration.
- Contemporary scientific publications and their thoughtful data visualization.
- Beautiful physical weather stations with their compact, immediately understandable displays.
- A living illustrated environment that establishes an emotional connection to the weather.

The interface should feel purpose-built for meteorology. Weather is not simply another dataset displayed through interchangeable dashboard cards.

Every component should demonstrate an understanding of what its measurements mean, how they relate to each other, and how people naturally interpret them.

The objective is **scientific depth without visual burden, information density without clutter, and beauty without sacrificing accuracy.**

### 2. Overall visual language

The application should feel atmospheric, contemporary, natural, refined, and quietly sophisticated.

Use atmospheric neutrals inspired by the colors of the sky, distant landscapes, clouds, mist, twilight and natural light.

Light mode should feel like a bright, softly illuminated environment rather than a sterile white administrative interface. Dark mode should evoke twilight and the night sky rather than a black developer console.

Surfaces should have subtle tonal differences. Borders should be delicate. Shadows should establish hierarchy only where necessary. Avoid making every component a floating card.

Use a restrained accent color, initially somewhere in the atmospheric blue-teal spectrum, while permitting station-specific customization.

The illustrations, semantic measurement colors and charts provide most of the visual richness. The surrounding interface should support them rather than compete with them.

Avoid excessive:

- Rounded rectangular containers nested inside other rounded containers.
- Large empty margins within small instruments.
- Decorative gradients unrelated to weather or data.
- Glassmorphism that compromises readability.
- Large headings that consume valuable display space.
- Multicolored badges and unnecessary status pills.
- Generic icon circles with arbitrary colored backgrounds.
- Identical cards for fundamentally different physical quantities.
- Dark-mode surfaces that are merely inverted versions of the light theme.

The interface should use a mixture of open information groups, integrated visualization surfaces, compact instruments and larger feature regions.

An instrument does not always need its own bordered card.

### 3. Typography and numerical expression

Use Barlow throughout the application by default.

Maintain independent design tokens for interface typography and numerical typography, even though both initially reference Barlow.

The typography should be elegant, compact and particularly attentive to numbers.

Use tabular lining numerals for measurements, timestamps, statistics and tables. Verify that the actual bundled font provides the required features, including in the chart rendering system.

Numbers are among the most important visual elements of WeatherPrism. They should be designed, not merely printed.

A primary temperature reading might use a large, relatively light type treatment, with the unit significantly smaller. Secondary observations should be compact but prominent. Labels should rarely compete with the numerical values they describe.

For example, the hierarchy of a temperature instrument might be:

    Outside temperature
    18.4°C
    Feels like 17.2°
    ↓ 12.1°    ↑ 21.6°
    Rising · +1.8° / 3h
    [Recent temperature sparkline]

This is an integrated instrument, not six unrelated text elements.

Use:

- Large primary figures with restrained font weights.
- Smaller but clearly legible units.
- Consistent decimal alignment in tables.
- Proper minus signs, degree symbols and scientific notation.
- Locale-aware decimal separators and time formats.
- Precision appropriate to each measurement.
- Semantic coloring of selected values and trends.
- Small pictograms to communicate meaning efficiently.

Do not indiscriminately bold all measurements. Hierarchy should come from size, weight, color, placement and surrounding context.

Missing measurements must be represented explicitly, never as numerical zero.

### 4. Meteorological color language

WeatherPrism's semantic color system is one of its most important design assets.

Colors should carry meaning across the entire application.

A temperature of −10°C should have a recognizable cool hue wherever it appears. A temperature of 35°C should have a recognizable warm hue. The same color logic should apply to instruments, charts, archive tables and relevant visualizations.

Establish continuous, perceptually coherent scales with meaningful physical anchors.

An illustrative temperature palette:

| Temperature | Color character |
|---|---|
| Extreme cold | Violet and deep indigo |
| Severe frost | Deep blue |
| Freezing | Cool blue |
| Cool | Cyan and blue-teal |
| Mild | Green-teal |
| Warm | Amber |
| Hot | Orange |
| Extreme heat | Red and deep warm hues |

These are conceptual color anchors, not a prescribed meteorological threshold standard.

Other observation domains should have their own appropriate visual languages:

- Precipitation: blues progressing toward more intense blue-violet hues.
- Wind: subdued colors for calm conditions and progressively more expressive colors for strong winds.
- UV: recognizable exposure-risk colors.
- Solar radiation: warm golden and amber tones.
- Humidity: atmospheric blue-teal hues.
- Pressure: restrained, distinct tones emphasizing tendencies rather than arbitrary danger thresholds.
- Air quality: applicable standards-based risk categories where supported.

Semantic scales must remain consistent when units are changed.

A temperature expressed in Fahrenheit must have the same physical color as its Celsius equivalent.

Light and dark modes may adapt luminance and saturation for contrast while preserving semantic meaning.

Station accent customization must remain independent of measurement colors. Choosing a pink interface accent must not change the meaning of precipitation or temperature colors.

Color must never be the sole carrier of important information.

### 5. The overview as a composed experience

The overview is the application's primary experience.

It should not simply present a collection of interchangeable metric cards. It should establish a coherent picture of the current atmospheric situation.

The first screen should communicate:

- What is happening outside.
- What the weather feels like.
- How conditions are changing.
- What happened recently.
- Which measurements are noteworthy.
- Whether the observations are current.

The animated scenery is a signature experience, but the application must remain exceptionally beautiful and functional without it.

On a sufficiently wide display, consider a composition resembling:

    ┌─────────────────────────────────────────────────────────────┐
    │ Station identity · Navigation · Update status · Preferences│
    ├───────────────────────────────────┬─────────────────────────┤
    │                                   │                         │
    │      Robin's Retreat              │  Current conditions     │
    │      Dynamic illustrated world    │  18.4°                  │
    │                                   │  Feels like 17.2°       │
    │                                   │  Today's low / high     │
    ├───────────────────────────────────┴─────────────────────────┤
    │ Live ·──────────── Interactive weather timeline ────────── │
    ├───────────────────────────────────┬─────────────────────────┤
    │                                   │ Wind instrument         │
    │ Primary interactive chart         │ Direction / gusts       │
    │ Temperature / selectable sensor   ├─────────────────────────┤
    │                                   │ Precipitation           │
    ├─────────────┬─────────────┬───────┴────────────┬────────────┤
    │ Humidity    │ Pressure    │ Solar / UV         │ Dew point  │
    │ Sparkline   │ Sparkline   │ Compact diagram    │ Sparkline  │
    ├─────────────┴─────────────┼────────────────────┴────────────┤
    │ Weather highlights       │ Solar and lunar observations    │
    └──────────────────────────┴─────────────────────────────────┘

This composition is illustrative, not a mandatory layout.

Use the available screen intelligently. Avoid simply extending every component across the full browser width or placing six identical cards in a row.

Different components deserve different proportions.

The scenic region should feel connected to the rest of the application, not like a random banner advertisement above a dashboard. Current observations may be integrated into its composition, placed adjacent to it, or presented on a carefully designed atmospheric surface.

Text over artwork must remain legible across all conditions.

### 6. Responsive information density

WeatherPrism should adapt its information architecture to available space, rather than merely rearranging cards.

**Mobile**

Prioritize current conditions, the illustrated world, temporal navigation, a primary chart and compact instruments.

Secondary information should be accessible through expandable sections or observation detail views. Avoid enormous vertically stacked cards that require excessive scrolling.

A two-column instrument layout can be highly effective even on phones.

**Tablet**

Treat tablets as a primary target, not an intermediate breakpoint.

The application should feel especially natural on a kitchen tablet, wall-mounted display or an iPad on a desk.

Use complementary columns, compact weather instruments, larger charts and an immersive scene.

**Desktop**

Provide a proper meteorological power view.

At Full HD resolutions and above, users should be able to inspect numerous measurements, trends and visualizations simultaneously.

Do not simply enlarge the mobile interface. Increase meaningful information density.

An optional compact presentation mode should further increase density and reduce or remove the illustrated scene.

At QHD and 4K resolutions, prevent individual charts and cards from becoming disproportionately large. Use additional columns, more simultaneous charts, or wider analytical compositions.

Every layout must remain coherent at its intended screen size.

### 7. Instruments rather than generic cards

Build a reusable instrument vocabulary, with each instrument adapted to the physical quantity it represents.

A good instrument combines several complementary forms of information:

- Current observation.
- Appropriate unit.
- Recent trend.
- Relevant minimum and maximum.
- Compact visualization.
- Contextual interpretation, where supported.
- Access to more detailed information.

Not every instrument requires all of these elements.

#### Temperature

Temperature is usually the primary observation.

Feature the numerical value prominently, using semantic temperature coloring.

Additional context may include:

- Apparent temperature.
- Daily minimum and maximum.
- Times of extrema.
- Recent change.
- Dew point comparison.
- A compact temperature range indicator.
- Recent time series.

A range indicator should show where the current temperature lies within today's measured range, using meaningful colors and accurately positioned markers.

#### Humidity and moisture

Show relative humidity with a clear numerical value and a compact trend.

A restrained linear or radial scale can provide useful context, but an enormous gauge displaying only 86% is wasteful.

Dew point deserves its own accessible observation and should also be integrated into temperature-related analysis.

Where supported, additional context may include wet-bulb temperature, vapor pressure deficit, absolute humidity or estimated condensation conditions.

#### Pressure

Pressure is particularly suitable for compact visualization.

Present the absolute pressure, recent tendency, and a small but informative sparkline.

A rising or falling arrow should be accompanied by the actual change and its time interval.

Pressure trend direction is often more immediately useful than a decorative pressure gauge.

Distinguish station pressure from sea-level-adjusted pressure where relevant.

#### Wind

Wind deserves a visually distinctive instrument.

Use a compass or directional dial with:

- Current or latest available direction.
- Sustained or interval-average wind speed.
- Gust speed.
- Cardinal direction and degrees.
- Recent direction variability, where available.

A compass should communicate the meteorological direction from which the wind is coming.

Avoid ambiguous arrow conventions.

A compact directional instrument can be complemented by a proper statistical wind rose in a larger visualization.

Wind speed and gusts should also have accessible historical charts and meaningful color scales.

#### Precipitation

Distinguish clearly between rainfall rate and accumulated precipitation.

A useful precipitation instrument may show:

- Current or recent rain rate.
- Today's accumulation.
- Month-to-date accumulation.
- Time since the last measurable rainfall.
- Recent precipitation bars.
- Wet-period context where available.

Zero precipitation is meaningful and must not be confused with missing data.

#### Solar radiation and UV

Solar measurements should feel visually connected to the sun's daily progression.

Show current irradiance, maximum irradiance, UV index and relevant accumulated quantities where supported.

A compact solar radiation chart may show measured radiation alongside an explicitly labeled theoretical clear-sky reference.

Use warm colors and visually meaningful daylight context.

#### Additional sensors

Custom sensors should receive the same design quality as standard observations.

Use their physical quantity, units and aggregation capabilities to select suitable reusable instruments.

Soil temperatures, soil moisture, air quality, extra temperature sensors and other environmental measurements must not appear as neglected raw database columns.

#### Station telemetry

Station health and technical measurements belong primarily in a dedicated technical view.

Use compact, precise tables and sparklines for reception quality, battery voltage, data availability, archive intervals and other available diagnostics.

Important failures or stale data should also be surfaced unobtrusively in the main interface.

### 8. The primary interactive chart

The application should contain a prominent, reusable chart workspace.

Its default observation will generally be outside temperature, but visitors should be able to switch to any available, publishable observation.

Clicking an instrument should be able to select that observation in the primary chart or open its detail view.

This creates a coherent interaction model resembling sophisticated physical weather stations: the compact instruments provide an overview, while the larger chart reveals the selected measurement in depth.

The chart workspace should support:

- Observation selection.
- Appropriate period selection.
- Touch and pointer inspection.
- Precise values at a selected timestamp.
- Minimum, maximum and average summaries.
- Comparison series where meaningful.
- Zooming and temporal exploration.
- Synchronized time selection where appropriate.
- Unit-aware labels and tooltips.

Do not require users to navigate to a completely separate page merely to see a larger pressure or humidity chart.

Every useful time-series observation should be chartable, subject to availability.

### 9. Chart design philosophy

Charts are first-class design elements.

Do not use unmodified ECharts defaults. Establish a coherent WeatherPrism chart theme and reusable chart configurations.

Charts should feel editorially designed, scientifically grounded and visually integrated into their surroundings.

Use:

- Fine, restrained grid lines.
- Appropriate axis density.
- Carefully formatted timestamps.
- Clear units.
- Selective annotations.
- Elegant line widths.
- Subtle area fills where meaningful.
- Consistent semantic colors.
- Precise, well-designed tooltips.
- Direct labels where they improve readability.
- Appropriate marker sizes.
- Responsive chart heights.

Axes should provide enough information for scientific interpretation without overwhelming the visualization.

Large charts should reveal details. Small charts should reveal tendencies.

Avoid excessive legends, unnecessary point markers, distracting animations and thick opaque fills.

Do not smooth away meaningful meteorological extrema or interpolate across missing measurements merely to make a chart look attractive.

Where visual interpolation is used, it must not misrepresent observations.

Use true temporal spacing, correct aggregation semantics and clearly identified reference values.

### 10. Visualization repertoire

WeatherPrism should develop a vocabulary of specialized visualizations rather than represent every quantity as an identical line chart.

#### Time-series charts

For temperature, dew point, humidity, pressure, wind speed and other continuous observations.

Use meaningful combinations such as temperature and dew point, or sustained wind and gusts.

Temperature series may use a fixed semantic color scale along the line or subtle region shading, provided the actual values remain clear.

#### Range charts

Display daily or monthly minima and maxima as vertical ranges, with an additional marker or line for the mean.

These are particularly useful in monthly and annual climatological views.

A month of temperature ranges communicates substantially more than three disconnected line charts.

#### Precipitation charts

Use interval bars for rainfall amounts and an appropriately labeled cumulative line for accumulation.

Do not apply area interpolation to discrete precipitation totals.

Clearly distinguish amount, accumulation and rate.

#### Wind roses

Provide genuine frequency-based polar wind roses.

Use directional sectors and stacked wind-speed classes.

Include calm observations and missing-data handling explicitly.

A wind rose should summarize the actual wind distribution over a selected period, not merely decorate a compass.

#### Wind direction timelines

Represent directional changes using appropriate circular visualization, directional glyphs or scatter-based representations.

Avoid misleading lines connecting 359° and 1° through the entire compass range.

#### Temperature and climate heatmaps

Use calendar heatmaps and hour-of-day versus day-of-year or month heatmaps to reveal seasonal and diurnal patterns.

These should be beautiful, compact and scientifically meaningful.

Provide legends, exact values on inspection and clear definitions of the underlying aggregation.

#### Historical comparisons

Show current monthly or annual development against previous periods or an explicitly defined historical reference.

Examples include annual rainfall accumulation, monthly temperature anomalies, seasonal changes and distributions of frost or hot days.

Historical references must be labeled according to their actual statistical basis.

#### Distribution charts

Where useful, provide histograms, percentile ranges or box plots for temperature, wind speeds and other suitable quantities.

These belong primarily in analytical and climatological views rather than the immediate overview.

#### Sparklines

Sparklines are essential for compact instruments.

They should be real miniature visualizations of recent observations, not decorative generated curves.

Use consistent styling, meaningful ranges, optional extremum markers and gaps where observations are missing.

Their purpose is to communicate the shape and tendency of recent conditions in minimal space.

### 11. The Weather Time Machine

Temporal exploration is a central product differentiator.

The interface should enable users to move through the last seven days of recorded weather naturally, as they would explore a weather timeline in Windy or similar applications.

A unified temporal control should combine:

- A clear live state.
- A draggable time cursor.
- Day boundaries.
- Date and time labels.
- Previous and next observation navigation.
- Optional playback.
- Convenient jumps to today, yesterday and earlier days.

The timeline itself may provide a compact visual summary of temperature or precipitation to help users identify interesting moments.

When the selected time changes, the entire relevant experience should respond coherently:

- Current-condition instruments.
- Animated scenery.
- Astronomical positions.
- Chart crosshairs.
- Selected observation labels.
- Weather-condition interpretation.

The application should distinguish clearly between live and historical mode.

Historical exploration must never make old measurements look like current observations.

Distinguish the selected instant from its surrounding period statistics. A user inspecting yesterday at 14:30 may still want to see yesterday's complete minimum, maximum and precipitation total.

Transitions should feel immediate, coordinated and calm.

The timeline is not merely another date picker. It is the interface through which the user relives the weather.

### 12. Astronomy as visual information

Astronomical information should be integrated beautifully into the meteorological experience.

Avoid relegating the entire almanac to a plain table of timestamps.

#### Solar journey

Create a specialized solar diagram showing the sun's progression relative to the horizon.

Where supported by the astronomical data, display:

- Sunrise and sunset.
- Current solar position.
- Solar noon.
- Day length.
- Twilight phases.
- Change in daylight duration.

The sun's position should be based on actual computed astronomical values rather than an arbitrary decorative curve.

The diagram should remain meaningful at high latitudes and during unusual daylight conditions.

Detailed numerical information can be placed compactly around or beneath the visualization.

#### Lunar instrument

Render the moon's actual phase and illumination as a beautiful graphical representation.

Complement it with:

- Phase name.
- Illumination percentage.
- Moonrise and moonset.
- Relevant upcoming phase information.

Avoid using an arbitrary crescent icon for every lunar phase.

The lunar and solar instruments should share the same atmospheric visual language as the rest of WeatherPrism.

### 13. Weather highlights and contextual intelligence

WeatherPrism should help people notice what matters.

Instead of merely showing that the temperature is 2.4°C, surface meaningful facts derived from available observations.

Examples:

- Coldest morning this month.
- Pressure has risen by 3.2 hPa over the last three hours.
- Sixth consecutive dry day.
- First frost of the season.
- Rainfall has exceeded the previous month's total.
- Daylight is increasing by approximately two minutes per day.

These highlights should be concise and visually integrated.

Do not make each one an oversized promotional card.

A small relevant pictogram, a short heading and one precise supporting sentence are often sufficient.

Prioritize genuinely interesting facts and avoid presenting trivial fluctuations as noteworthy events.

The experience should feel intelligent without requiring generative AI or speculative interpretations.

### 14. Archive and climatological views

The archive should resemble an interactive meteorological atlas rather than a file browser or an old-fashioned generated weather report.

A monthly view should establish a coherent picture of that month through:

- Prominent summary statistics.
- Daily temperature range charts.
- Precipitation distribution and accumulation.
- Wind distribution.
- Available sunshine or solar measurements.
- Relevant threshold-day counts.
- Significant extrema.
- Compact daily observation tables.

Annual views should show the larger seasonal structure through monthly distributions, cumulative quantities, annual cycles and meaningful comparisons.

Long-term climatological views should reveal patterns that are difficult to identify from individual measurements.

Use seasonally appropriate visual structure, historical references, consistent semantic colors and carefully designed statistical summaries.

#### Tables

Tables remain essential for meteorological work.

They should be compact, elegant and efficient to scan.

Use:

- Aligned tabular numbers.
- Clearly grouped observation columns.
- Units in column headings where appropriate.
- Subtle row separators.
- Restrained semantic value coloring.
- Sticky headers where beneficial.
- Clear distinctions between minimum, maximum, average and total.
- Sorting or observation-group selection where useful.
- Responsive handling of wide datasets.

Do not sacrifice accessibility or precision for minimalism.

Archive tables should complement their visualizations. Users should be able to recognize a pattern in a chart and inspect the exact figures in the corresponding table.

### 15. Iconography and pictograms

Develop a coherent visual vocabulary for meteorological quantities.

Use conventional interface icons for navigation and actions, complemented by specialized weather and observation pictograms.

Pictograms should communicate meaning quickly while reducing repetitive textual labels.

Useful distinctions include:

- Temperature and apparent temperature.
- Dew point and humidity.
- Wind direction and gusts.
- Rain rate and accumulation.
- Pressure and pressure tendency.
- Solar radiation and UV.
- Soil moisture and soil temperature.
- Daily extrema and statistical means.
- Sunrise, sunset and twilight.
- Sensor availability and freshness.

Prefer simple, recognizable forms with consistent visual weight.

Do not use emoji as production instrument icons.

The solar prism identity may inform selected geometric motifs, atmospheric accents and weather symbols, but should not be forced into every component.

### 16. Robin's Retreat and the illustrated experience

The illustrated world is WeatherPrism's signature emotional layer.

It should evoke a peaceful, coherent temperate countryside, with natural depth, layered landscapes, rich but balanced colors and an atmosphere that changes with the environment.

Robin is a charming female robin with a visually natural, gender-neutral appearance.

She inhabits a consistent region containing her cottage, surrounding meadows, a lakeside and a panoramic lookout.

The artwork should feel sophisticated enough for adults, beautiful enough to invite repeated visits, and coherent enough to establish a recognizable identity.

Avoid excessively childish illustration, flat corporate vector imagery, sterile geometric scenery and arbitrary AI-generated backgrounds.

The supplied concept illustration establishes the intended richness, atmosphere, composition and attention to detail.

The implementation does not need to reproduce its pixel-level complexity.

The scenery should respond meaningfully to:

- Time of day and astronomical illumination.
- Season and regional climate profile.
- Inferred atmospheric conditions.
- Wind and precipitation intensity.
- Temperature and ground conditions where supported.
- Historical observation selection.

Gentle animation is desirable during calm conditions. Stronger wind or precipitation should produce correspondingly more expressive environmental movement.

Small details such as chimney smoke, drifting clouds, swaying vegetation, moving water, butterflies or an occasionally moving robin can provide substantial atmosphere.

The renderer remains an independent component. Do not couple the meteorological application to a particular illustration technology.

The scene must support static presentation, reduced motion and complete disabling.

The artistic layer must not falsely imply that decorative elements or uncertain weather classifications are direct instrument observations.

### 17. Interaction and motion

Interactions should feel deliberate, responsive and refined.

Chart selections, theme changes, unit conversions and temporal exploration should update coherently throughout the application.

Use animation to clarify transitions, reveal relationships and provide gentle environmental movement.

Avoid excessive entrance animations, constantly bouncing instruments, animated counters and transitions that delay access to information.

A weather station should remain calm even when the weather is not.

Make interactive components discoverable without surrounding everything with buttons.

Clicking or tapping a numerical instrument should lead naturally toward its associated chart or detailed observations.

Tooltips and accessible labels should provide additional context without cluttering the default view.

### 18. Theme and customization coherence

Light mode, dark mode and automatic theme selection are fundamental product features.

The entire visual system must respond consistently:

- Interface surfaces and borders.
- Numerical typography.
- Charts and tooltips.
- SVG instruments.
- Tables.
- Pictograms.
- Semantic palettes.
- Navigation and controls.

Do not maintain independently designed chart colors that become inconsistent when the interface theme changes.

Use shared design tokens and a centralized semantic palette system.

Allow station operators to customize branding, accent colors, fonts, observation priorities and presentation density without requiring changes to core application code.

The application should remain visually coherent even with a customized pink, green, purple or warm amber accent.

### 19. Visual quality verification

A functionally correct component is not necessarily a finished component.

The implementation agent must actively evaluate visual quality using rendered browser screenshots, realistic meteorological fixtures and different screen sizes.

Review the application in:

- Mobile portrait.
- Tablet portrait and landscape.
- Full HD desktop.
- QHD or similarly spacious desktop.
- Light and dark themes.
- Customized accent colors.
- Sparse and extensive sensor configurations.
- Hot, cold, calm, windy, rainy and dry conditions.
- Stations with significant historical archives.
- Both live and historical observation modes.

Inspect the overall composition as well as individual components.

Questions to evaluate:

- Is the most important information immediately apparent?
- Is the numerical typography beautiful and precise?
- Does the page feel like a weather application rather than a generic dashboard?
- Are the charts visually coherent and scientifically readable?
- Is the available screen space being used intelligently?
- Are compact instruments genuinely compact?
- Do the visualizations reveal relationships and patterns?
- Are the different measurements represented appropriately?
- Does the application remain beautiful when the scenery is disabled?
- Would a meteorology enthusiast enjoy exploring this interface?
- Would a scientific institution be comfortable publishing its measurements through it?

Iterate on the visual implementation where the answer is no.

Do not consider the work finished merely because the data is present and the components render without errors.

### 20. Final creative principle

WeatherPrism should make weather feel tangible.

A temperature should communicate more than a number. A wind instrument should reveal the movement of the atmosphere. A precipitation chart should tell the story of a rainfall event. An annual visualization should reveal the rhythm of the seasons.

The interface should invite people to explore their environment with curiosity.

It should be possible to understand the current weather in seconds and spend considerably longer investigating the relationships, events and patterns hidden within years of observations.

WeatherPrism is not simply a way to publish measurements.

It is a way to experience, explore and understand the weather in all its dimensions.