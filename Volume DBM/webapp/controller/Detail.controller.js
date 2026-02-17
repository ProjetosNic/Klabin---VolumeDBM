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
	"sap/m/SelectDialog",
	"sap/m/StandardListItem"
], function (BaseController,
	Filter,
	Sorter,
	JSONModel,
	FlattenedDataset,
	FeedItem,
	Text,
	ColumnListItem,
	MessageToast,
	SelectDialog,
	StandardListItem) {
	"use strict";

	return BaseController.extend("zpp_ind_florestal.volume_dbm.controller.Detail", {
		   onInit: function () {
			   // Set default date to 20/12/2024
			   var oDatePicker = this.getView().byId("idDatePicker");
			   // Esconde gráficos e tabelas inicialmente
			   this._setContentVisible(false);
		   },
			   /**
				* Exibe ou esconde gráficos e tabelas
				* @param {boolean} bVisible
				*/
			   _setContentVisible: function(bVisible) {
				   var oView = this.getView();
				   ["idPinusVizFrame", "idPinusTable", "idEucaVizFrame", "idEucaTable", "idPinusDensityText", "idEucaDensityText"].forEach(function(sId) {
					   var oCtrl = oView.byId(sId);
					   if (oCtrl) {
						   oCtrl.setVisible(bVisible);
					   }
				   });
			   },
		onBuscarButtonPress: function (oEvent) {
			// Populate filter combos on first search
			   this._populateFilterCombos();
			   // Exibe gráficos e tabelas ao buscar
			   this._setContentVisible(true);

			var oDataPicker = this.getView().byId("idDatePicker");
			var sDate = oDataPicker.getDateValue();
			if (!sDate) {
				MessageToast.show("Please select a date");
				return;
			}
			var sDateStr = sDate.toISOString().split('T')[0]; // yyyy-MM-dd

			var aFilters = [new Filter("Data", sap.ui.model.FilterOperator.EQ, sDateStr)];

			// Add other filters if selected
			var oPatiosInput = this.getView().byId("idPatiosInput");
			if (oPatiosInput.getValue()) {
				aFilters.push(new Filter("Patios", sap.ui.model.FilterOperator.EQ, oPatiosInput.getValue()));
			}
			var oLinhaInput = this.getView().byId("idLinhaInput");
			if (oLinhaInput.getValue()) {
				aFilters.push(new Filter({ filters: "LinhaProducao" }, sap.ui.model.FilterOperator.EQ, oLinhaInput.getValue()));
			}
			var oTurnosInput = this.getView().byId("idTurnosInput");
			var sTurno = oTurnosInput.data("key") || "";
			if (sTurno) {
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
			var oTipoConsumoInput = this.getView().byId("idTipoConsumoInput");
			if (oTipoConsumoInput.getValue()) {
				aFilters.push(new Filter("TipoConsumo", sap.ui.model.FilterOperator.EQ, oTipoConsumoInput.getValue()));
			}
			var oFiltroPumaInput = this.getView().byId("idFiltroPumaInput");
			if (oFiltroPumaInput.getValue()) {
				aFilters.push(new Filter("FiltroPUMA", sap.ui.model.FilterOperator.EQ, oFiltroPumaInput.getValue()));
			}

			this._bindChartsAndTables(aFilters);
		},

		// Handlers delegando para os métodos antigos (retrocompatibilidade)
		onInputPatiosValueHelpRequest: function(oEvent) {
			if (this.onValueHelpPatios) { this.onValueHelpPatios(oEvent); }
		},
		onInputLinhaValueHelpRequest: function(oEvent) {
			if (this.onValueHelpLinha) { this.onValueHelpLinha(oEvent); }
		},
		onInputTurnosValueHelpRequest: function(oEvent) {
			if (this.onValueHelpTurnos) { this.onValueHelpTurnos(oEvent); }
		},
		onInputTipoConsumoValueHelpRequest: function(oEvent) {
			if (this.onValueHelpTipoConsumo) { this.onValueHelpTipoConsumo(oEvent); }
		},
		onInputFiltroPumaValueHelpRequest: function(oEvent) {
			if (this.onValueHelpFiltroPuma) { this.onValueHelpFiltroPuma(oEvent); }
		},
		_populateFilterCombos: function () {
			var oModel = this.getView().getModel();
			if (!oModel) {
				return;
			}
			var that = this;
			// Check if already populated
			if (this._filterValues && this._filterValues.patios && this._filterValues.patios.length > 0) {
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
					that._filterValues = {
						patios: Object.keys(oPatios).sort(),
						linha: Object.keys(oLinha).sort(),
						tipoConsumo: Object.keys(oTipoConsumo).sort(),
						filtroPuma: Object.keys(oFiltroPuma).sort()
					};
				},
				error: function (oError) {
					console.error("Erro ao carregar filtros:", oError);
				}
			});
		},
		_openSelectDialog: function (sTitle, aItems, fnConfirm) {
			var oDialog = new SelectDialog({
				title: sTitle,
				items: {
					path: "/items",
					template: new StandardListItem({
						title: "{text}"
					})
				},
				search: function (oEvent) {
					var sValue = oEvent.getParameter("value");
					var oFilter = new Filter("text", sap.ui.model.FilterOperator.Contains, sValue);
					oEvent.getSource().getBinding("items").filter([oFilter]);
				},
				confirm: function (oEvent) {
					var oItem = oEvent.getParameter("selectedItem");
					if (oItem) {
						var oObj = oItem.getBindingContext().getObject();
						fnConfirm(oObj.text, oObj.key);
					}
					oDialog.destroy();
				},
				cancel: function () {
					oDialog.destroy();
				}
			});
			oDialog.setModel(new JSONModel({ items: aItems }));
			oDialog.open();
		},
		onValueHelpPatios: function () {
			this._populateFilterCombos();
			var aItems = (this._filterValues && this._filterValues.patios || []).map(function (sValue) {
				return { key: sValue, text: sValue };
			});
			this._openSelectDialog("Selecionar Pátios", aItems, function (sText, sKey) {
				var oInput = this.getView().byId("idPatiosInput");
				oInput.setValue(sText);
				oInput.data("key", sKey);
			}.bind(this));
		},
		onValueHelpLinha: function () {
			this._populateFilterCombos();
			var aItems = (this._filterValues && this._filterValues.linha || []).map(function (sValue) {
				return { key: sValue, text: sValue };
			});
			this._openSelectDialog("Selecionar Linha de Produção", aItems, function (sText, sKey) {
				var oInput = this.getView().byId("idLinhaInput");
				oInput.setValue(sText);
				oInput.data("key", sKey);
			}.bind(this));
		},
		onValueHelpTurnos: function () {
			var aItems = [
				{ key: "", text: "Todos os Turnos" },
				{ key: "01", text: "Turno 01 (00 ao 07)" },
				{ key: "02", text: "Turno 02 (08 ao 15)" },
				{ key: "03", text: "Turno 03 (16 ao 23)" }
			];
			this._openSelectDialog("Selecionar Turnos", aItems, function (sText, sKey) {
				var oInput = this.getView().byId("idTurnosInput");
				oInput.setValue(sText);
				oInput.data("key", sKey);
			}.bind(this));
		},
		onValueHelpTipoConsumo: function () {
			this._populateFilterCombos();
			var aItems = (this._filterValues && this._filterValues.tipoConsumo || []).map(function (sValue) {
				return { key: sValue, text: sValue };
			});
			this._openSelectDialog("Selecionar Tipo de Consumo", aItems, function (sText, sKey) {
				var oInput = this.getView().byId("idTipoConsumoInput");
				oInput.setValue(sText);
				oInput.data("key", sKey);
			}.bind(this));
		},
		onValueHelpFiltroPuma: function () {
			this._populateFilterCombos();
			var aItems = (this._filterValues && this._filterValues.filtroPuma || []).map(function (sValue) {
				return { key: sValue, text: sValue };
			});
			this._openSelectDialog("Selecionar Filtro PUMA", aItems, function (sText, sKey) {
				var oInput = this.getView().byId("idFiltroPumaInput");
				oInput.setValue(sText);
				oInput.data("key", sKey);
			}.bind(this));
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
								DensidadePonderada: 0,
								VolumeTotal: 0,
								count: 0
							};
						}
						oHoraMap[sHora].Lic += parseFloat(item.Lic || 0);
						oHoraMap[sHora].Lsc += parseFloat(item.Lsc || 0);
						oHoraMap[sHora].Meta += parseFloat(item.Meta || 0);
						oHoraMap[sHora].DensidadePonderada += parseFloat(item.DensidadePonderada || 0);
						oHoraMap[sHora].VolumeTotal += parseFloat(item.VolumeTotal || 0);
						oHoraMap[sHora].count += 1;
					});
					// Calcular densidade ponderada geral: Sum(DensidadePonderada) / Sum(VolumeTotal)
					var fTotalPonderadaPinus = 0, fTotalVolumePinus = 0;
					Object.keys(oHoraMap).forEach(function (sHora) {
						fTotalPonderadaPinus += oHoraMap[sHora].DensidadePonderada;
						fTotalVolumePinus += oHoraMap[sHora].VolumeTotal;
					});
					var fOverallDensidadePinus = fTotalVolumePinus > 0 ? fTotalPonderadaPinus / fTotalVolumePinus : 0;

					// Convert map to array - densidade ponderada por hora: Sum(DensidadePonderada) / Sum(VolumeTotal)
					aItems = Object.keys(oHoraMap).map(function (sHora) {
						var oItem = oHoraMap[sHora];
						return {
							Hora: oItem.Hora,
							Lic: (oItem.Lic / oItem.count).toFixed(3),
							Lsc: (oItem.Lsc / oItem.count).toFixed(3),
							Meta: (oItem.Meta / oItem.count).toFixed(3),
							DensidadeAcumuladaPinus: (oItem.VolumeTotal > 0 ? oItem.DensidadePonderada / oItem.VolumeTotal : 0).toFixed(3),
							VolumeTotal: oItem.VolumeTotal.toFixed(3)
						};
					}).sort(function (a, b) { return parseInt(a.Hora) - parseInt(b.Hora); });

					// === Montagem do gráfico Pinus (VizFrame) ===
					// Usa o mesmo dataset já agregado por hora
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
					// Calculate sums, averages and scale
					var fSumVolumeTotal = 0;
					var fSumLic = 0, fSumLsc = 0, fSumMeta = 0;
					var iCount = aItems.length;
					var fMinVal = null;
					var fMaxVal = null;
					aItems.forEach(function (item) {
						var fLic = parseFloat(item.Lic || 0);
						var fLsc = parseFloat(item.Lsc || 0);
						var fMeta = parseFloat(item.Meta || 0);
						var fDen = parseFloat(item.DensidadeAcumuladaPinus || 0);
						fSumVolumeTotal += parseFloat(item.VolumeTotal || 0);
						fSumLic += fLic;
						fSumLsc += fLsc;
						fSumMeta += fMeta;
						[fLic, fLsc, fMeta, fDen].forEach(function (fVal) {
							if (!isFinite(fVal)) {
								return;
							}
							if (fMinVal === null || fVal < fMinVal) {
								fMinVal = fVal;
							}
							if (fMaxVal === null || fVal > fMaxVal) {
								fMaxVal = fVal;
							}
						});
					});
					var fAvgLic = iCount > 0 ? fSumLic / iCount : 0;
					var fAvgLsc = iCount > 0 ? fSumLsc / iCount : 0;
					var fAvgMeta = iCount > 0 ? fSumMeta / iCount : 0;

					oPinusChart.setVizProperties(this._getVizProperties(["#2b7d2b"], fAvgLic, fAvgLsc, fAvgMeta, fMinVal, fMaxVal));
					// Set density value (média ponderada = Sum DensidadePonderada / Sum VolumeTotal)
				this.getView().byId("idPinusDensityText").setText(fOverallDensidadePinus.toFixed(3));
					// Add sum row
					aItems.push({
						Hora: "Total",
						Lic: fAvgLic.toFixed(3),
						Lsc: fAvgLsc.toFixed(3),
						Meta: fAvgMeta.toFixed(3),
						DensidadeAcumuladaPinus: fOverallDensidadePinus.toFixed(3),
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
								DensidadePonderada: 0,
								VolumeTotal: 0,
								count: 0
							};
						}
						oHoraMap[sHora].Lic += parseFloat(item.Lic || 0);
						oHoraMap[sHora].Lsc += parseFloat(item.Lsc || 0);
						oHoraMap[sHora].Meta += parseFloat(item.Meta || 0);
						oHoraMap[sHora].DensidadePonderada += parseFloat(item.DensidadePonderada || 0);
						oHoraMap[sHora].VolumeTotal += parseFloat(item.VolumeTotal || 0);
						oHoraMap[sHora].count += 1;
					});
					// Calcular densidade ponderada geral: Sum(DensidadePonderada) / Sum(VolumeTotal)
					var fTotalPonderadaEuca = 0, fTotalVolumeEuca = 0;
					Object.keys(oHoraMap).forEach(function (sHora) {
						fTotalPonderadaEuca += oHoraMap[sHora].DensidadePonderada;
						fTotalVolumeEuca += oHoraMap[sHora].VolumeTotal;
					});
					var fOverallDensidadeEuca = fTotalVolumeEuca > 0 ? fTotalPonderadaEuca / fTotalVolumeEuca : 0;

					// Convert map to array - densidade ponderada por hora: Sum(DensidadePonderada) / Sum(VolumeTotal)
					aItems = Object.keys(oHoraMap).map(function (sHora) {
						var oItem = oHoraMap[sHora];
						return {
							Hora: oItem.Hora,
							Lic: (oItem.Lic / oItem.count).toFixed(3),
							Lsc: (oItem.Lsc / oItem.count).toFixed(3),
							Meta: (oItem.Meta / oItem.count).toFixed(3),
							DensidadeAcumuladaEucalipto: (oItem.VolumeTotal > 0 ? oItem.DensidadePonderada / oItem.VolumeTotal : 0).toFixed(3),
							VolumeTotal: oItem.VolumeTotal.toFixed(3)
						};
					}).sort(function (a, b) { return parseInt(a.Hora) - parseInt(b.Hora); });

					// === Montagem do gráfico Eucalipto (VizFrame) ===
					// Usa o mesmo dataset já agregado por hora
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
					// Calculate sums, averages and scale
					var fSumVolumeTotal = 0;
					var fSumLic = 0, fSumLsc = 0, fSumMeta = 0;
					var iCount = aItems.length;
					var fMinVal = null;
					var fMaxVal = null;
					aItems.forEach(function (item) {
						var fLic = parseFloat(item.Lic || 0);
						var fLsc = parseFloat(item.Lsc || 0);
						var fMeta = parseFloat(item.Meta || 0);
						var fDen = parseFloat(item.DensidadeAcumuladaEucalipto || 0);
						fSumVolumeTotal += parseFloat(item.VolumeTotal || 0);
						fSumLic += fLic;
						fSumLsc += fLsc;
						fSumMeta += fMeta;
						[fLic, fLsc, fMeta, fDen].forEach(function (fVal) {
							if (!isFinite(fVal)) {
								return;
							}
							if (fMinVal === null || fVal < fMinVal) {
								fMinVal = fVal;
							}
							if (fMaxVal === null || fVal > fMaxVal) {
								fMaxVal = fVal;
							}
						});
					});
					var fAvgLic = iCount > 0 ? fSumLic / iCount : 0;
					var fAvgLsc = iCount > 0 ? fSumLsc / iCount : 0;
					var fAvgMeta = iCount > 0 ? fSumMeta / iCount : 0;

					oEucaChart.setVizProperties(this._getVizProperties(["#2b7d2b"], fAvgLic, fAvgLsc, fAvgMeta, fMinVal, fMaxVal));
					// Set density value (média ponderada = Sum DensidadePonderada / Sum VolumeTotal)
				this.getView().byId("idEucaDensityText").setText(fOverallDensidadeEuca.toFixed(3));
					// Add sum row
					aItems.push({
						Hora: "Total",
						Lic: fAvgLic.toFixed(3),
						Lsc: fAvgLsc.toFixed(3),
						Meta: fAvgMeta.toFixed(3),
						DensidadeAcumuladaEucalipto: fOverallDensidadeEuca.toFixed(3),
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
		},
		_buildReferenceLines: function (fLic, fLsc, fMeta) {
			var aLines = [];
			if (isFinite(fLic)) {
				aLines.push({
					value: fLic,
					label: { text: "LIC" },
					color: "#d32f2f"
				});
			}
			if (isFinite(fLsc)) {
				aLines.push({
					value: fLsc,
					label: { text: "LSC" },
					color: "#f9a825"
				});
			}
			if (isFinite(fMeta)) {
				aLines.push({
					value: fMeta,
					label: { text: "Meta" },
					color: "#1976d2"
				});
			}
			return aLines;
		},
		_getVizProperties: function (aColorPalette, fLic, fLsc, fMeta, fMinVal, fMaxVal) {
			var aLines = this._buildReferenceLines(fLic, fLsc, fMeta);
			var oPlotArea = {
				"colorPalette": aColorPalette,
				"dataLabel": {
					"visible": true
				}
			};
			if (aLines.length > 0) {
				oPlotArea.referenceLine = {
					"line": {
						"valueAxis": aLines
					}
				};
			}
			var oScale = {
				"fixedRange": false,
				"minValue": 0
			};
			if (isFinite(fMinVal) && isFinite(fMaxVal)) {
				var fPadding = (fMaxVal - fMinVal) * 0.1;
				if (!isFinite(fPadding) || fPadding <= 0) {
					fPadding = Math.abs(fMaxVal) * 0.1;
				}
				oScale = {
					"fixedRange": true,
					"minValue": fMinVal - fPadding,
					"maxValue": fMaxVal + fPadding
				};
			}
			return {
				"plotArea": oPlotArea,
				"valueAxis": {
					"title": { "visible": false },
					"label": {
						"formatString": [["0,00"]]
					},
					"scale": oScale
				},
				"categoryAxis": {
					"title": { "visible": false }
				},
				"general": {
					"groupData": false
				}
			};
		}
	});
});
