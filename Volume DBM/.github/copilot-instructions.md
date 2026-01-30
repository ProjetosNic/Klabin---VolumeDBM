# SAP Fiori Chart Demo App - AI Coding Guidelines

## Architecture Overview
This is a freestyle SAP Fiori application demonstrating SAPUI5 VizFrame chart visualizations. It uses a master-detail SplitApp layout where:
- **Master view** provides controls for chart type (Bar/Line/Column/Stacked), measure selection (Profit/Cost/Revenue), color palette, and popover effects
- **Detail view** renders the VizFrame chart based on URL parameters
- Data comes from a JSON model (`ByItemCity_sum.json`) with sales data by Item Category
- Routing passes complex parameter strings for chart configuration

## Key Components
- `Component.js`: Initializes router and device model
- `BaseController.js`: Provides router access and URL parameter parsing logic
- `Master.controller.js`: Handles user selections, builds parameter strings, navigates to detail
- `Detail.controller.js`: Parses parameters, configures VizFrame with FlattenedDataset and FeedItems
- Views use XML templating with sap.m and sap.viz.ui5.controls

## Development Workflows
- **Local development**: `npm run start-local` (uses ui5-local.yaml with backend proxy to S4D system)
- **FLP testing**: `npm run start` (opens in Fiori Launchpad sandbox)
- **Build**: `npm run build` (UI5 build with cachebuster)
- **Deploy**: `npm run deploy` (fiori verify for deployment readiness)

## Project Conventions
- **Namespace**: `zpp_ind_florestal.volume_dbm` - use this for all new components
- **Routing**: Complex parameter encoding in URLs (e.g., `chartType=Bar&color=Default_Color&tooltip=Default&measureNames=ProfitCostRevenue`)
- **VizFrame Setup**: Always create FlattenedDataset with dimensions/measures, add FeedItems for axis labels and values
- **i18n**: All user-facing text goes in `i18n/i18n.properties`
- **Async Views**: All views loaded asynchronously (manifest.json setting)
- **Popover**: Custom popover actions attached to VizFrame select events

## Common Patterns
- **Parameter Parsing**: Use `parseURL()` from BaseController to decode route parameters into structured objects
- **Chart Switching**: Call `switchChartInfo()` with parsed params to update VizFrame properties
- **Dataset Creation**: Build FlattenedDataset with path to model data, dimensions as categories, measures as selected values
- **Feed Items**: Create primaryValues (Measure) and axisLabels (Dimension) feeds for VizFrame
- **Color Palettes**: Use DefaultPropertiesHelper for default colors, custom arrays for semantic colors

## Integration Points
- **Backend**: Proxies to S4D system at 10.162.2.112:100 with client 100
- **UI5 Resources**: Served from https://ui5.sap.com (version 1.120.35)
- **Data Model**: Currently mock JSON; replace with OData service for real backend integration

## Code Examples
**Adding a new measure:**
1. Update `ByItemCity_sum.json` with new measure field
2. Add StandardListItem in Master.view.xml
3. Update parsing logic in Master.controller.js `onRouteMatched` to handle new measure
4. Modify `getFeedItem()` in Detail.controller.js to include new measure in values array

**Custom popover action:**
```javascript
this.chartPopover.setActionItems([{
    type: 'navigation',
    text: 'Custom Action',
    press: function() { /* handle action */ }
}]);
```

Focus on maintaining the parameter-driven chart configuration pattern when extending functionality.