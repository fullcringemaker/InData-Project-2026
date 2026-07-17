i18n.registerTranslations({
    en: {
        'task-type': 'Task type',
        'choose-task-type': 'Choose task type',
        'task': 'Task',
        'choose-task': 'Choose task',
        'resource': 'Resource',
        'choose-resource': 'Choose resource',
        'all-tasks': 'All tasks',
        'all-resources': 'All resources',
        'uptime-legend': 'Uptime legend',
    },
    ru: {
        'task-type': 'Тип задачи',
        'choose-task-type': 'Выберите тип задачи',
        'task': 'Задача',
        'choose-task': 'Выберите задачу',
        'resource': 'Сервис',
        'choose-resource': 'Выберите сервис',
        'all-tasks': 'Все задачи',
        'all-resources': 'Все сервисы',
        'uptime-legend': 'Легенда uptime',
    },
});

class UptimeTable {
    constructor(resourceType = "kdig") {
        this.container = undefined;
        this.url = "/api/check_resource/uptime/";
        this.allData = null;
        this.showResource = undefined;
        this.currentResourceType = resourceType;
        this.uptimeLevels = [
            { interval: [0.75, null], color: "lightgreen" },
            { interval: [0.5, 0.75], color: "khaki" },
            { interval: [0.25, 0.5], color: "orange" },
            { interval: [0, 0.25], color: "red" },
            { interval: null, color: "gray" },
        ];
        this.cachedTasks = undefined;
    }

    setContainerID(containerId) {
        this.container = document.getElementById(containerId);
    }

    setUrl(url) {
        this.url = url;
    }

    setUptimeLevels(uptimeLevels) {
        this.uptimeLevels = uptimeLevels;
    }

    async loadData(resourceType, showResource = undefined) {
        try {
            const params = {
                resource_type: resourceType,
            };
            if (showResource !== undefined && showResource !== "") {
                params["resources"] = showResource;
            }
            if (this.taskId !== undefined && this.taskId !== "") {
                params["task_id"] = this.taskId;
            }
            const response = await fetch(
                this.url + "?" + new URLSearchParams(params),
            );
            return await response.json();
        } catch (error) {
            this.container.innerText = "Ошибка загрузки данных.";
            return null;
        }
    }

    async loadTasks() {
        try {
            const response = await fetch("/api/meas/scheduled_tasks/");
            const data = await response.json();
            return data;
        } catch (error) {
            this.container.innerText = "Ошибка загрузки данных.";
            return null;
        }
    }

    async buildUptimeTable(resourceType = "kdig", selectedResource = "all") {
        if (this.container === undefined) {
            this.container = document.createElement("div");
        }
        this.container.innerHTML = "";
        this.currentResourceType = resourceType;

        this.allData = await this.loadData(resourceType, this.showResource);

        if (!this.allData) {
            return;
        }

        let dataToRender = this.allData;
        if (selectedResource !== "all" && selectedResource !== "") {
            dataToRender = this.allData.filter(
                (item) => item.resource === selectedResource,
            );
        }

        if (dataToRender.length === 0) {
            this.container.innerText = "Нет данных для отображения";
            return;
        }

        const grouped = this.groupByResource(dataToRender);
        for (const [resource, records] of Object.entries(grouped)) {
            this.container.appendChild(this.renderTable(resource, records));
        }

        this.renderLegend();
    }

    groupByResource(data) {
        const result = {};
        for (const item of data) {
            if (!result[item.resource]) {
                result[item.resource] = [];
            }
            result[item.resource].push(item);
        }
        return result;
    }

    getColor(uptime) {
        if (uptime === null) {
            const nullLevel = this.uptimeLevels.find(
                (level) => level.interval === null,
            );
            return nullLevel ? nullLevel.color : "gray";
        }
        for (const level of this.uptimeLevels) {
            if (level.interval !== null) {
                const [min, max] = level.interval;
                if (uptime >= min && (max === null || uptime < max)) {
                    return level.color;
                }
            }
        }
        return "white";
    }

    renderTable(resource, records) {
        const table = document.createElement("table");
        table.style.width = "100%";

        const cities = [...new Set(records.map((record) => record.city))];
        const providers = [...new Set(records.map((record) => record.provider))];

        const header = document.createElement("tr");
        header.appendChild(document.createElement("th"));
        for (const provider of providers) {
            const th = document.createElement("th");
            th.textContent = provider;
            header.appendChild(th);
        }
        table.appendChild(header);

        for (const city of cities) {
            const row = document.createElement("tr");
            const cityCell = document.createElement("th");
            cityCell.textContent = city;
            row.appendChild(cityCell);

            for (const provider of providers) {
                const cell = document.createElement("td");
                const entry = records.find(
                    (record) => record.city === city && record.provider === provider,
                );
                if (entry) {
                    cell.style.backgroundColor = this.getColor(entry.uptime);
                    cell.textContent = entry.uptime !== null ? (entry.uptime * 100).toFixed(1) + "%" : "N/A";
                } else {
                    cell.textContent = "-";
                    cell.style.backgroundColor = "#eee";
                }
                row.appendChild(cell);
            }

            table.appendChild(row);
        }

        const caption = document.createElement("caption");
        caption.textContent = `Ресурс: ${resource}`;
        table.prepend(caption);

        return table;
    }

    renderLegend() {
        return;
        const legendContainer = document.createElement("div");
        legendContainer.className = "legend";
        const title = document.createElement("span");
        title.className = "legend-title";
        title.textContent = i18n.t("uptime-legend");
        legendContainer.appendChild(title);
        for (const level of this.uptimeLevels) {
            const item = document.createElement("div");
            item.className = "legend-item";

            const colorBox = document.createElement("div");
            colorBox.className = "legend-color";
            colorBox.style.backgroundColor = level.color;

            const label = document.createElement("span");

            if (level.interval === null) {
                label.textContent = "N/A";
            } else {
                const [min, max] = level.interval;

                if (min !== null && max !== null) {
                    label.textContent =
                        `${min * 100}–${max * 100}%`;
                } else if (min !== null && max === null) {
                    label.textContent =
                        `≥${min * 100}%`;
                } else if (min === null && max !== null) {
                    label.textContent =
                        `<${max * 100}%`;
                } else {
                    label.textContent = "N/A";
                }
            }

            item.appendChild(colorBox);
            item.appendChild(label);
            legendContainer.appendChild(item);
        }

        this.container.appendChild(legendContainer);
    }

    async getContent(options = {}) {
        this.showResource = options.resources;
        this.taskId = options.task_id;
        const resourceType = options.task_type || this.currentResourceType;
        const selectedResource = options.resources || "all";
        await this.buildUptimeTable(resourceType, selectedResource);
        return this.container.innerHTML;
    }

    async getParameters(config = {}) {
        if (this.cachedTasks === undefined) {
            this.cachedTasks = await this.loadTasks();
        }
        let data = this.cachedTasks;
        if (!data) {
            data = [];
        }
        const taskTypes = [...new Set(data.map((item) => item.task))];
        if (config.task_type !== undefined && config.task_type !== "") {
            data = data.filter((item) => item.task === config.task_type);
        }
        const defaultTaskType = config.task_type !== undefined ? config.task_type : taskTypes.length ? taskTypes[0] : undefined;

        const tasks = data.map((item) => {
            return {
                id: item.id,
                label: `${item.destination}` + (item.tags.length ? " (" + item.tags.map((tag) => tag.tag).join(", ") + ")" : ""),
            };
        });
        tasks.unshift({
            id: "",
            label: i18n.t("all-tasks"),
        });
        const resources = [...new Set(data.map((item) => item.destination))].map(
            (resource) => {
                return {
                    id: resource,
                    label: resource,
                };
            },
        );
        resources.unshift({
            id: "",
            label: i18n.t("all-resources"),
        });
        return {
            task_type: {
                label: i18n.t("task-type"),
                type: "select",
                options: taskTypes,
                default: defaultTaskType,
                description: i18n.t("choose-task-type"),
                refreshOnChange: true,
            },
            task_id: {
                label: i18n.t("task"),
                type: "select",
                options: tasks,
                default: "",
                description: i18n.t("choose-task"),
            },
            resources: {
                label: i18n.t("resource"),
                type: "select",
                options: resources,
                default: "",
                description: i18n.t("choose-resource"),
            },
        };
    }
}