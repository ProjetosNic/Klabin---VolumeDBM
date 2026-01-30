sap.ui.define([
	"zpp_ind_florestal/volume_dbm/controller/BaseController",
	"sap/ui/model/Filter",
	"sap/ui/model/Sorter",
	"sap/ui/model/json/JSONModel",
	"sap/viz/ui5/data/FlattenedDataset",
	"sap/viz/ui5/controls/common/feeds/FeedItem",
	"sap/m/Text",
	"sap/m/ColumnListItem",
	"sap/m/MessageToast",
	"sap/ui/core/Item"
], function (BaseController,
	Filter,
	Sorter,
	JSONModel,
	FlattenedDataset,
	FeedItem,
	Text,
	ColumnListItem,
	MessageToast,
	Item) {
	"use strict";

	return BaseController.extend("zpp_ind_florestal.volume_dbm.controller.Detail", {
		onInit: function () {
			// Set default date to 20/12/2024
			var oDatePicker = this.getView().byId("idDatePicker");
			var dDefaultDate = new Date(2024, 11, 20); // month is 0-indexed, so 11 = December
			oDatePicker.setDateValue(dDefaultDate);
		},
		onSearch: function (oEvent) {
			// Populate filter combos on first search
			this._populateFilterCombos();

			var oDataPicker = this.getView().byId("idDatePicker");
			var sDate = oDataPicker.getDateValue();
			if (!sDate) {
				MessageToast.show("Please select a date");
				return;
			}
			var sDateStr = sDate.toISOString().split('T')[0]; // yyyy-MM-dd

			var aFilters = [new Filter("Data", sap.ui.model.FilterOperator.EQ, sDateStr)];

			// Add other filters if selected
			var oPatiosCombo = this.getView().byId("idPatiosComboBox");
			if (oPatiosCombo.getSelectedKey()) {
				aFilters.push(new Filter("Patios", sap.ui.model.FilterOperator.EQ, oPatiosCombo.getSelectedKey()));
			}
			var oLinhaCombo = this.getView().byId("idLinhaComboBox");
			if (oLinhaCombo.getSelectedKey()) {
				aFilters.push(new Filter({ filters: "LinhaProducao" }, sap.ui.model.FilterOperator.EQ, oLinhaCombo.getSelectedKey()));
			}
			var oTurnosCombo = this.getView().byId("idTurnosComboBox");
			if (oTurnosCombo.getSelectedKey()) {
				var sTurno = oTurnosCombo.getSelectedKey();
				var aHoraValues = [];
				if (sTurno === "01") {
					aHoraValues = ["00", "01", "02", "03", "04", "05", "06", "07"];
				} else if (sTurno === "02") {
					aHoraValues = ["08", "09", "10", "11", "12", "13", "14", "15"];
				} else if (sTurno === "03") {
					aHoraValues = ["16", "17", "18", "19", "20", "21", "22", "23"];
				}
				var aEqFilters = aHoraValues.map(function (sHora) {
					return new Filter("Hora", sap.ui.model.FilterOperator.EQ, sHora);
				});
				aFilters.push(new Filter({ filters: aEqFilters, and: false }));
			}
			var oTipoConsumoCombo = this.getView().byId("idTipoConsumoComboBox");
			if (oTipoConsumoCombo.getSelectedKey()) {
				aFilters.push(new Filter("TipoConsumo", sap.ui.model.FilterOperator.EQ, oTipoConsumoCombo.getSelectedKey()));
			}
			var oFiltroPumaCombo = this.getView().byId("idFiltroPumaComboBox");
			if (oFiltroPumaCombo.getSelectedKey()) {
				aFilters.push(new Filter("FiltroPUMA", sap.ui.model.FilterOperator.EQ, oFiltroPumaCombo.getSelectedKey()));
			}

			this._bindChartsAndTables(aFilters);
		},
		_populateFilterCombos: function () {
			var oModel = this.getView().getModel();
			if (!oModel) {
				return;
			}
			var that = this;
			// Check if combos already have items
			var oPatiosCombo = that.getView().byId("idPatiosComboBox");
			if (oPatiosCombo && oPatiosCombo.getItems().length > 0) {
				return; // Already populated
			}
			oModel.read("/ZC_VOL_DBM_QUERY", {
				success: function (oData) {
					if (!oData || !oData.results) {
						return;
					}
					var aItems = oData.results;
					var oPatios = {};
					var oLinha = {};
					var oTipoConsumo = {};
					var oFiltroPuma = {};
					aItems.forEach(function (item) {
						if (item.Patios) oPatios[item.Patios] = true;
						if (item.LinhaProducao) oLinha[item.LinhaProducao] = true;
						if (item.TipoConsumo) oTipoConsumo[item.TipoConsumo] = true;
						if (item.FiltroPUMA) oFiltroPuma[item.FiltroPUMA] = true;
					});
					// Set Patios
					var aPatios = Object.keys(oPatios).sort();
					if (oPatiosCombo) {
						aPatios.forEach(function (sValue) {
							oPatiosCombo.addItem(new Item({ key: sValue, text: sValue }));
						});
					}
					// Set Linha
					var aLinha = Object.keys(oLinha).sort();
					var oLinhaCombo = that.getView().byId("idLinhaComboBox");
					if (oLinhaCombo) {
						aLinha.forEach(function (sValue) {
							oLinhaCombo.addItem(new Item({ key: sValue, text: sValue }));
						});
					}
					// Set TipoConsumo
					var aTipoConsumo = Object.keys(oTipoConsumo).sort();
					var oTipoConsumoCombo = that.getView().byId("idTipoConsumoComboBox");
					if (oTipoConsumoCombo) {
						aTipoConsumo.forEach(function (sValue) {
							oTipoConsumoCombo.addItem(new Item({ key: sValue, text: sValue }));
						});
					}
					// Set FiltroPuma
					var aFiltroPuma = Object.keys(oFiltroPuma).sort();
					var oFiltroPumaCombo = that.getView().byId("idFiltroPumaComboBox");
					if (oFiltroPumaCombo) {
						aFiltroPuma.forEach(function (sValue) {
							oFiltroPumaCombo.addItem(new Item({ key: sValue, text: sValue }));
						});
					}
				},
				error: function (oError) {
					console.error("Erro ao carregar filtros:", oError);
				}
			});
		},
		_bindChartsAndTables: function (aFilters) {
			var oModel = this.getView().getModel();
			var oPinusChart = this.getView().byId("idPinusVizFrame");
			var oEucaChart = this.getView().byId("idEucaVizFrame");
			
			// Pinus Table
			var oPinusTable = this.getView().byId("idPinusTable");

			var aPinusFilters = aFilters.concat([new Filter("Genero", sap.ui.model.FilterOperator.EQ, "Pinus")]);
			oModel.read("/ZC_VOL_DBM_QUERY", {
				filters: aPinusFilters,
				sorters: [new Sorter("Hora", false, false, function (a, b) { return parseInt(a) - parseInt(b); })],
				success: function (oData) {
					var aItems = oData.results;
					// Group by Hora to avoid duplicates
					var oHoraMap = {};
					aItems.forEach(function (item) {
						var sHora = item.Hora;
						if (!oHoraMap[sHora]) {
							oHoraMap[sHora] = {
								Hora: item.Hora,
								Lic: 0,
								Lsc: 0,
								Meta: 0,
								DensidadeAcumuladaPinus: 0,
								VolumeTotal: 0,
								count: 0
							};
						}
						oHoraMap[sHora].Lic += parseFloat(item.Lic || 0);
						oHoraMap[sHora].Lsc += parseFloat(item.Lsc || 0);
						oHoraMap[sHora].Meta += parseFloat(item.Meta || 0);
						oHoraMap[sHora].DensidadeAcumuladaPinus += parseFloat(item.DensidadeAcumuladaPinus || 0);
						oHoraMap[sHora].VolumeTotal += parseFloat(item.VolumeTotal || 0);
						oHoraMap[sHora].count += 1;
					});
					// Convert map to array - calculate averages for Lic, Lsc, Meta
					aItems = Object.keys(oHoraMap).map(function (sHora) {
						var oItem = oHoraMap[sHora];
						return {
							Hora: oItem.Hora,
							Lic: (oItem.Lic / oItem.count).toFixed(3),
							Lsc: (oItem.Lsc / oItem.count).toFixed(3),
							Meta: (oItem.Meta / oItem.count).toFixed(3),
							DensidadeAcumuladaPinus: oItem.DensidadeAcumuladaPinus.toFixed(3),
							VolumeTotal: oItem.VolumeTotal.toFixed(3)
						};
					}).sort(function (a, b) { return parseInt(a.Hora) - parseInt(b.Hora); });

					// Use same data for Pinus Chart
					var oPinusChartModel = new JSONModel({ results: aItems });
					oPinusChart.setLegendVisible(false);
					oPinusChart.setModel(oPinusChartModel);
					var oPinusDataset = new FlattenedDataset({
						dimensions: [{ name: "Hora", value: "{Hora}" }],
						measures: [{ name: "Densidade", value: "{DensidadeAcumuladaPinus}" }],
						data: {
							path: "/results"
						}
					});
					oPinusChart.setDataset(oPinusDataset);
					oPinusChart.removeAllFeeds();
					oPinusChart.addFeed(new FeedItem({
						'uid': "primaryValues",
						'type': "Measure",
						'values': ["Densidade"]
					}));
					oPinusChart.addFeed(new FeedItem({
						'uid': "axisLabels",
						'type': "Dimension",
						'values': ["Hora"]
					}));
					oPinusChart.setVizProperties({
						"plotArea": {
							"colorPalette": ["#2b7d2b"],
							"dataLabel": {
								"visible": false
							}
						},
						"valueAxis": {
							"title": { "visible": false },
							"label": {
								"formatString": [["0,00"]]
							},
							"scale": {
								"fixedRange": false,
								"minValue": 0
							}
						},
						"categoryAxis": {
							"title": { "visible": false }
						},
						"general": {
							"groupData": false
						}
					});

					// Calculate sums and averages
					var fSumVolumeTotal = 0;
					var fSumLic = 0, fSumLsc = 0, fSumMeta = 0, fSumDensidade = 0;
					var iCount = aItems.length;
					aItems.forEach(function (item) {
						fSumVolumeTotal += parseFloat(item.VolumeTotal || 0);
						fSumLic += parseFloat(item.Lic || 0);
						fSumLsc += parseFloat(item.Lsc || 0);
						fSumMeta += parseFloat(item.Meta || 0);
						fSumDensidade += parseFloat(item.DensidadeAcumuladaPinus || 0);
					});
					var fAvgLic = fSumLic / 24;
					var fAvgLsc = fSumLsc / 24;
					var fAvgMeta = fSumMeta / 24;
					var fAvgDensidade = fSumDensidade / 24;
					// Set density value
				this.getView().byId("idPinusDensityText").setText(fAvgDensidade.toFixed(3));
					// Add sum row
					aItems.push({
						Hora: "Total",
						Lic: fAvgLic.toFixed(3),
						Lsc: fAvgLsc.toFixed(3),
						Meta: fAvgMeta.toFixed(3),
						DensidadeAcumuladaPinus: fAvgDensidade.toFixed(3),
						VolumeTotal: fSumVolumeTotal.toFixed(3)
					});
					// Set items
					oPinusTable.removeAllItems();
					aItems.forEach(function (item) {
						var oItem = new ColumnListItem({
							cells: [
								new Text({ text: item.Hora }),
								new Text({ text: item.Lic }),
								new Text({ text: item.Lsc }),
								new Text({ text: item.Meta }),
								new Text({ text: item.DensidadeAcumuladaPinus }),
								new Text({ text: item.VolumeTotal })
							]
						});
						if (item.Hora === "Total") {
							oItem.getCells().forEach(function (cell) {
								cell.addStyleClass("sapUiEmphasized");
							});
						}
						oPinusTable.addItem(oItem);
					});
				}.bind(this),
				error: function () {
					MessageToast.show("Erro ao carregar dados Pinus");
				}
			});
			// Euca Table
			var oEucaTable = this.getView().byId("idEucaTable");
			var aEucaFilters = aFilters.concat([new Filter("Genero", sap.ui.model.FilterOperator.EQ, "Eucalipto")]);

			oModel.read("/ZC_VOL_DBM_QUERY", {
				filters: aEucaFilters,
				sorters: [new Sorter("Hora", false, false, function (a, b) { return parseInt(a) - parseInt(b); })],
				success: function (oData) {
					var aItems = oData.results;
					// Group by Hora to avoid duplicates
					var oHoraMap = {};
					aItems.forEach(function (item) {
						var sHora = item.Hora;
						if (!oHoraMap[sHora]) {
							oHoraMap[sHora] = {
								Hora: item.Hora,
								Lic: 0,
								Lsc: 0,
								Meta: 0,
								DensidadeAcumuladaEucalipto: 0,
								VolumeTotal: 0,
								count: 0
							};
						}
						oHoraMap[sHora].Lic += parseFloat(item.Lic || 0);
						oHoraMap[sHora].Lsc += parseFloat(item.Lsc || 0);
						oHoraMap[sHora].Meta += parseFloat(item.Meta || 0);
						oHoraMap[sHora].DensidadeAcumuladaEucalipto += parseFloat(item.DensidadeAcumuladaEucalipto || 0);
						oHoraMap[sHora].VolumeTotal += parseFloat(item.VolumeTotal || 0);
						oHoraMap[sHora].count += 1;
					});
					// Convert map to array - calculate averages for Lic, Lsc, Meta
					aItems = Object.keys(oHoraMap).map(function (sHora) {
						var oItem = oHoraMap[sHora];
						return {
							Hora: oItem.Hora,
							Lic: (oItem.Lic / oItem.count).toFixed(3),
							Lsc: (oItem.Lsc / oItem.count).toFixed(3),
							Meta: (oItem.Meta / oItem.count).toFixed(3),
							DensidadeAcumuladaEucalipto: oItem.DensidadeAcumuladaEucalipto.toFixed(3),
							VolumeTotal: oItem.VolumeTotal.toFixed(3)
						};
					}).sort(function (a, b) { return parseInt(a.Hora) - parseInt(b.Hora); });

					// Use same data for Euca Chart
					var oEucaChartModel = new JSONModel({ results: aItems });
					oEucaChart.setModel(oEucaChartModel);
					oEucaChart.setLegendVisible(false);
					var oEucaDataset = new FlattenedDataset({
						dimensions: [{ name: "Hora", value: "{Hora}" }],
						measures: [{ name: "Densidade", value: "{DensidadeAcumuladaEucalipto}" }],
						data: {
							path: "/results"
						}
					});
					oEucaChart.setDataset(oEucaDataset);
					oEucaChart.removeAllFeeds();
					oEucaChart.addFeed(new FeedItem({
						'uid': "primaryValues",
						'type': "Measure",
						'values': ["Densidade"]
					}));
					oEucaChart.addFeed(new FeedItem({
						'uid': "axisLabels",
						'type': "Dimension",
						'values': ["Hora"]
					}));
					oEucaChart.setVizProperties({
						"plotArea": {
							"colorPalette": ["#2b7d2b"],
							"dataLabel": {
								"visible": false
							}
						},
						"valueAxis": {
							"title": { "visible": false },
							"label": {
								"formatString": [["0,00"]]
							},
							"scale": {
								"fixedRange": false,
								"minValue": 0
							}
						},
						"categoryAxis": {
							"title": { "visible": false }
						},
						"general": {
							"groupData": false
						}
					});

					// Calculate sums and averages
					var fSumVolumeTotal = 0;
					var fSumLic = 0, fSumLsc = 0, fSumMeta = 0, fSumDensidade = 0;
					var iCount = aItems.length;
					aItems.forEach(function (item) {
						fSumVolumeTotal += parseFloat(item.VolumeTotal || 0);
						fSumLic += parseFloat(item.Lic || 0);
						fSumLsc += parseFloat(item.Lsc || 0);
						fSumMeta += parseFloat(item.Meta || 0);
						fSumDensidade += parseFloat(item.DensidadeAcumuladaEucalipto || 0);
					});
					// ========== CORREÇÃO: MÉDIA REAL ==========
					var fAvgLic = iCount > 0 ? fSumLic / iCount : 0;
					var fAvgLsc = iCount > 0 ? fSumLsc / iCount : 0;
					var fAvgMeta = iCount > 0 ? fSumMeta / iCount : 0;
					var fAvgDensidade = iCount > 0 ? fSumDensidade / iCount : 0;
					// Set density value
				this.getView().byId("idEucaDensityText").setText(fAvgDensidade.toFixed(3));
					// Add sum row
					aItems.push({
						Hora: "Total",
						Lic: fAvgLic.toFixed(3),
						Lsc: fAvgLsc.toFixed(3),
						Meta: fAvgMeta.toFixed(3),
						DensidadeAcumuladaEucalipto: fAvgDensidade.toFixed(3),
						VolumeTotal: fSumVolumeTotal.toFixed(3)
					});
					// Set items
					oEucaTable.removeAllItems();
					aItems.forEach(function (item) {
						var oItem = new ColumnListItem({
							cells: [
								new Text({ text: item.Hora }),
								new Text({ text: item.Lic }),
								new Text({ text: item.Lsc }),
								new Text({ text: item.Meta }),
								new Text({ text: item.DensidadeAcumuladaEucalipto }),
								new Text({ text: item.VolumeTotal })
							]
						});
						if (item.Hora === "Total") {
							oItem.getCells().forEach(function (cell) {
								cell.addStyleClass("sapUiEmphasized");
							});
						}
						oEucaTable.addItem(oItem);
					});
				}.bind(this),
				error: function () {
					MessageToast.show("Erro ao carregar dados Eucalipto");
				}
			});
		},
		onRouteMatched: function (oEvent) {
			this._populateFilterCombos();
		}
	});
});
