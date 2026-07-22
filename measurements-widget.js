i18n.registerTranslations({
    en: {
        "task-type": "Task type",
        "choose-task-type": "Choose task type",
        "all-task-types": "All task types",
        "resource": "Resource",
        "choose-resource": "Choose resource",
        "all-resources": "All resources",
        "period": "Period",
        "choose-period": "Choose measurement period",
        "period-last": "6 hours",
        "period-day": "1 day",
        "period-week": "1 week",
        "values-count": "Number of values",
        "choose-values-count": "Choose number of displayed values",
        "measurement-time": "Measurement time",
        "probe-server": "Probe server",
        "status": "Status",
        "rtt": "RTT",
        "last-measurements": "Latest measurements",
    },
    ru: {
        "task-type": "Тип задачи",
        "choose-task-type": "Выберите тип задачи",
        "all-task-types": "Все типы задач",
        "resource": "Сервис",
        "choose-resource": "Выберите сервис",
        "all-resources": "Все сервисы",
        "period": "Период",
        "choose-period": "Выберите период измерений",
        "period-last": "6 часов",
        "period-day": "1 день",
        "period-week": "1 неделя",
        "values-count": "Количество значений",
        "choose-values-count": "Выберите количество отображаемых значений",
        "measurement-time": "Время измерения",
        "probe-server": "Сервер измерения",
        "status": "Статус",
        "rtt": "RTT",
        "last-measurements": "Последние измерения",
    },
});

class MeasurementsTable {
    constructor() {
        this.container = undefined;
        this.url = "/api/meas/measurements/";
        this.tasksUrl = "/api/meas/scheduled_tasks/";
        this.cachedTasks = undefined;
    }

    setContainerID(containerId) {
        this.container = document.getElementById(containerId);
    }

    setUrl(url) {
        this.url = url;
    }

    async loadData(period = "last", count = 10, selectedTaskType = "",  selectedResource = "") {
        try {
            const params = {
                period: period,
            };
            let nextUrl = this.url + "?" + new URLSearchParams(params);
            const result = [];
            let loadedPages = 0;
            const maximumPages = 100;

            while (nextUrl !== null && result.length < count && loadedPages < maximumPages) {
                const response = await fetch(nextUrl);
                if (!response.ok) {
                    throw new Error("HTTP error: " + response.status);
                }
                const data = await response.json();
                if (!Array.isArray(data.results)) {
                    throw new Error("В ответе API отсутствует массив results");
                }

                for (const item of data.results) {
                    let itemTaskType = "";
                    if (item.task !== undefined && item.task !== null) {
                        itemTaskType = String(item.task);
                    }
                    let itemResource = "";
                    if (item.destination !== undefined && item.destination !== null) {
                        itemResource = String(item.destination).trim();
                    }
                    if (selectedTaskType !== "" && itemTaskType !== selectedTaskType) {
                        continue;
                    }
                    if (selectedResource !== "" && itemResource !== selectedResource.trim()) {
                        continue;
                    }
                    result.push(item);
                    if (result.length >= count) {
                        break;
                    }
                }
                nextUrl = null;
                if (data.next !== undefined && data.next !== null && data.next !== "") {
                    nextUrl = data.next;
                }
                loadedPages++;
            }
            return result.slice(0, count);
        } 
        catch (error) {
            console.error("Ошибка загрузки измерений:", error);
            if (this.container !== undefined) {
                this.container.innerText = "Ошибка загрузки данных.";
            }
            return null;
        }
    }

    async loadTasks() {
        try {
            const response = await fetch(this.tasksUrl);
            if (!response.ok) {
                throw new Error("HTTP error: " + response.status);
            }
            const data = await response.json();
            if (Array.isArray(data)) {
                return data;
            }
            if (data !== null && data !== undefined && Array.isArray(data.results)) {
                return data.results;
            }
            return [];
        } 
        catch (error) {
            console.error("Ошибка загрузки задач:", error);
            return [];
        }
    }

    async buildMeasurementsTable(period = "last", count = 10, selectedTaskType = "", selectedResource = "") {
        if (this.container === undefined) {
            this.container = document.createElement("div");
        }
        this.container.innerHTML = "";
        this.container.style.overflowX = "auto";
        const data = await this.loadData(period, count, selectedTaskType, selectedResource);
        if (data === null) {
            return;
        }
        if (data.length === 0) {
            this.container.innerText = "Нет данных для отображения";
            return;
        }
        const table = this.renderTable(data);
        this.container.appendChild(table);
    }

    renderTable(records) {
        const table = document.createElement("table");
        table.style.width = "100%";
        const caption = document.createElement("caption");
        caption.textContent = i18n.t("last-measurements");
        table.appendChild(caption);

        const header = document.createElement("tr");

        const headers = [
            i18n.t("measurement-time"),
            i18n.t("task-type"),
            i18n.t("resource"),
            i18n.t("probe-server"),
            i18n.t("status"),
            i18n.t("rtt"),
        ];

        for (const headerText of headers) {
            const th = document.createElement("th");
            th.textContent = headerText;
            header.appendChild(th);
        }
        table.appendChild(header);

        for (const record of records) {
            const row = document.createElement("tr");
            
            let measurementTime = record.created;
            if (record.operational_data !== undefined && record.operational_data !== null && record.operational_data.probe_tm !== undefined && record.operational_data.probe_tm !== null) {
                measurementTime = record.operational_data.probe_tm;
            }

            let taskType = "-";
            if (record.task !== undefined && record.task !== null) {
                taskType = String(record.task);
            }

            let resource = "-";
            if (record.destination !== undefined && record.destination !== null) {
                resource = String(record.destination).trim();
            }

            let probeServer = "-";
            if (record.probe_server !== undefined && record.probe_server !== null) {
                probeServer = String(record.probe_server);
            }
            
            let status = "-";
            if (record.status !== undefined && record.status !== null) {
                status = String(record.status);
            } else if (record.operational_data !== undefined && record.operational_data !== null && record.operational_data.status !== undefined && record.operational_data.status !== null) {
                status = String(record.operational_data.status);
            } else if (record.operational_data !== undefined && record.operational_data !== null && record.operational_data.result !== undefined && record.operational_data.result !== null) {
                status = String(record.operational_data.result);
            }

            let rttText = "N/A";
            if (record.rtt !== undefined && record.rtt !== null) {
                const rttNumber = Number(record.rtt);
                if (Number.isFinite(rttNumber)) {
                    rttText = rttNumber.toFixed(2) + " ms";
                }
            }

            const values = [
                this.formatDate(measurementTime),
                taskType,
                resource,
                probeServer,
                status,
                rttText,
            ];

            for (const value of values) {
                const cell = document.createElement("td");
                cell.textContent = value;
                row.appendChild(cell);
            }
            table.appendChild(row);
        }
        return table;
    }

    formatDate(value) {
        if (value === undefined || value === null || value === "") {
            return "-";
        }
        const date = new Date(value);
        if (Number.isNaN(date.getTime())) {
            return String(value);
        }
        return date.toLocaleString("ru-RU");
    }

    async getContent(widgetConfig = {}) {
        let selectedTaskType = "";
        if (widgetConfig.task_type !== undefined && widgetConfig.task_type !== null) {
            selectedTaskType = String(widgetConfig.task_type);
        }

        let selectedResource = "";
        if (widgetConfig.resources !== undefined && widgetConfig.resources !== null) {
            selectedResource = String(widgetConfig.resources);
        }

        let period = "last";
        if (widgetConfig.period !== undefined && widgetConfig.period !== null && widgetConfig.period !== "") {
            period = String(widgetConfig.period);
        }

        let count = 10;
        if (widgetConfig.count !== undefined && widgetConfig.count !== null && widgetConfig.count !== "") {
            const parsedCount = Number(widgetConfig.count);
            if (Number.isFinite(parsedCount) && parsedCount > 0) {
                count = Math.floor(parsedCount);
            }
        }

        await this.buildMeasurementsTable(period, count, selectedTaskType, selectedResource);
        return this.container.innerHTML;
    }

    async getParameters(config = {}) {
        if (this.cachedTasks === undefined) {
            this.cachedTasks = await this.loadTasks();
        }

        let tasks = this.cachedTasks;
        if (!Array.isArray(tasks)) {
            tasks = [];
        }

        let selectedTaskType = "";
        if (config.task_type !== undefined && config.task_type !== null) {
            selectedTaskType = String(config.task_type);
        }

        const taskTypeNames = [];
        for (const task of tasks) {
            if (task.task === undefined || task.task === null) {
                continue;
            }
            const taskType = String(task.task);
            if (!taskTypeNames.includes(taskType)) {
                taskTypeNames.push(taskType);
            }
        }

        const taskTypeOptions = [
            {
                id: "",
                label: i18n.t("all-task-types"),
            },
        ];

        for (const taskType of taskTypeNames) {
            taskTypeOptions.push({
                id: taskType,
                label: taskType,
            });
        }

        const resourceNames = [];
        for (const task of tasks) {
            let taskType = "";
            if (task.task !== undefined && task.task !== null) {
                taskType = String(task.task);
            }
            if (selectedTaskType !== "" && taskType !== selectedTaskType) {
                continue;
            }
            if (task.destination === undefined || task.destination === null) {
                continue;
            }
            const resource = String(task.destination).trim();
            if (resource !== "" && !resourceNames.includes(resource)) {
                resourceNames.push(resource);
            }
        }

        const resourceOptions = [
            {
                id: "",
                label: i18n.t("all-resources"),
            },
        ];

        for (const resource of resourceNames) {
            resourceOptions.push({
                id: resource,
                label: resource,
            });
        }

        let selectedResource = "";
        if (config.resources !== undefined && config.resources !== null) {
            selectedResource = String(config.resources);
        }

        let selectedPeriod = "last";
        if (config.period !== undefined && config.period !== null && config.period !== "") {
            selectedPeriod = String(config.period);
        }

        let selectedCount = "10";
        if (config.count !== undefined && config.count !== null && config.count !== "") {
            selectedCount = String(config.count);
        }

        const periods = [
            {
                id: "last",
                label: i18n.t("period-last"),
            },
            {
                id: "day",
                label: i18n.t("period-day"),
            },
            {
                id: "week",
                label: i18n.t("period-week"),
            },
        ];

        const counts = [
            {
                id: "10",
                label: "10",
            },
            {
                id: "20",
                label: "20",
            },
            {
                id: "50",
                label: "50",
            },
            {
                id: "100",
                label: "100",
            },
        ];
        return {
            task_type: {
                label: i18n.t("task-type"),
                type: "select",
                options: taskTypeOptions,
                default: selectedTaskType,
                description: i18n.t("choose-task-type"),
                refreshOnChange: true,
            },
            resources: {
                label: i18n.t("resource"),
                type: "select",
                options: resourceOptions,
                default: selectedResource,
                description: i18n.t("choose-resource"),
            },
            period: {
                label: i18n.t("period"),
                type: "select",
                options: periods,
                default: selectedPeriod,
                description: i18n.t("choose-period"),
            },
            count: {
                label: i18n.t("values-count"),
                type: "select",
                options: counts,
                default: selectedCount,
                description: i18n.t("choose-values-count"),
            },
        };
    }
}