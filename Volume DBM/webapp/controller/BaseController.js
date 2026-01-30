sap.ui.define([
	"sap/ui/core/mvc/Controller",
	"sap/ui/core/UIComponent"
], function(Controller, UIComponent) {
	"use strict";

	return Controller.extend("zpp_ind_florestal.volume_dbm.controller.BaseController", {
		getRouter: function() {
			return UIComponent.getRouterFor(this);
		},
		getEventBus: function() {
			return sap.ui.getCore().getEventBus();
		},
		parseURL: function(oEvent) {
			var args = oEvent.getParameter('arguments');
			var parameters, temp;
			var urlInfo = {
				chartIndex: {id: 0},
				colorIndex: {id: 1},
				popoverIndex: {id: 2},
				measureIndex: {id: 3}
			};
			if (args.chartIndex) { // translate url parameters by type
				parameters = args.chartIndex;
				temp = parameters.split('&');
				for (var i = 0; i < temp.length; ++i) {
					temp[i] = temp[i].split('=').pop();
				}
				for (var elem in urlInfo) {
					urlInfo[elem].value = temp[urlInfo[elem].id];
				}
			}
			return urlInfo;
		},
		onExit: function() {
			// Cleanup on exit
		},
	});
});
