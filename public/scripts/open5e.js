
// Open5e integration for the D&D Character Creator.
// Keeps local SRD 5.2.1 data as the authority for character mechanics.
// Open5e content is supplemental; always verify the source document.

(function () {
    "use strict";

    const API = "https://api.open5e.com/v2";
    const DOCUMENT = "srd-2024";
    const MAX_PAGES = 20;
    const cache = {};
    const pending = {};

    // Load all pages of an Open5e collection.
    async function getCollection(category) {

        if (cache[category]) return cache[category];
        if (pending[category]) return pending[category];
        pending[category] = fetchCollection(category);
        try {
            return await pending[category];
        } finally {
            delete pending[category];
        }
    }

    async function fetchCollection(category) {

        const allowed = [
            "species",
            "classes",
            "backgrounds",
            "spells",
            "feats",
            "equipment",
            "items"
        ];

        if (!allowed.includes(category)) {
            throw new Error(
                "Unsupported Open5e category: " + category
            );
        }

        let url =
            API + "/" + (category === "equipment" ? "items" : category) +
            "/?document__key__in=" +
            encodeURIComponent(DOCUMENT);

        const items = [];
        let page = 0;

        while (url && page < MAX_PAGES) {

            const response = await fetch(url);

            if (!response.ok) {
                throw new Error(
                    "Open5e returned HTTP " + response.status
                );
            }

            const body = await response.json();

            if (!Array.isArray(body.results)) {
                throw new Error(
                    "Unexpected Open5e response format"
                );
            }

            // Avoid mixing other editions or sources.
            for (const item of body.results) {

                const source = item.document;

                const sourceKey =
                    typeof source === "string"
                        ? source
                        : (source &&
                            (source.key || source.slug));

                if (sourceKey === DOCUMENT) {
                    items.push(item);
                }
            }

            if (body.next) {

                const next = new URL(body.next, url);

                if (next.origin !== new URL(API).origin) {
                    throw new Error(
                        "Unexpected pagination URL"
                    );
                }

                url = next.href;

            } else {
                url = null;
            }

            page++;
        }

        if (url) {
            throw new Error(
                "Open5e pagination limit reached"
            );
        }

        cache[category] = items;

        return items;
    }

    // Find an API entry matching a selected name.
    function matchingItem(items, name) {

        const normalized =
            String(name).trim().toLowerCase();

        return items.find(function(item) {

            return String(item.name || "")
                .trim()
                .toLowerCase() === normalized;
        });
    }

    // Get a plain-text description from an entry.
    function safeDescription(item) {

        const keys = [
            "description",
            "desc",
            "summary"
        ];

        for (const key of keys) {

            if (
                typeof item[key] === "string" &&
                item[key].trim()
            ) {

                return item[key]
                    .replace(/<[^>]*>/g, " ")
                    .replace(/\s+/g, " ")
                    .trim();
            }
        }

        return "This entry has no plain-text " +
            "description in the API response.";
    }

    // Connect an Open5e collection to a dropdown.
    async function attachDetails(
        selectId,
        category,
        containerId
    ) {

        const select =
            document.getElementById(selectId);

        const container =
            document.getElementById(containerId);

        if (!select || !container) {
            return;
        }

        let items;

        try {

            container.textContent =
                "Loading Open5e " + category + "...";

            items = await getCollection(category);

            if (items.length === 0) {

                container.textContent =
                    "No matching 2024 SRD entries " +
                    "were returned by Open5e.";

                return;
            }

        } catch (error) {

            container.textContent =
                "Open5e unavailable. " +
                "Local SRD options still work.";

            console.warn(error);

            return;
        }

        // Update the displayed details.
        function update() {

            container.replaceChildren();

            if (!select.value) {

                container.textContent =
                    "Choose an option to view " +
                    "its Open5e details.";

                return;
            }

            const item = matchingItem(
                items,
                select.value
            );

            if (!item) {

                container.textContent =
                    "No matching Open5e entry for " +
                    select.value +
                    ". The local SRD option is still available.";

                return;
            }

            const title =
                document.createElement("h3");

            title.textContent = item.name;

            const description =
                document.createElement("p");

            description.textContent =
                safeDescription(item);

            container.append(
                title,
                description
            );
        }

        select.addEventListener(
            "change",
            update
        );

        update();
    }


    // Shared data loader for both creator pages. The API is authoritative
    // for available matching SRD names and descriptions. Local JSON remains
    // the validated mechanics adapter until every API field is mapped.
    async function loadCharacterData() {
        const names = ["species", "classes", "backgrounds", "rules"];
        const files = await Promise.all(names.map(async name => {
            const response = await fetch("data/" + name + ".json");
            if (!response.ok) throw new Error("Cannot load " + name + ".json");
            return response.json();
        }));
        const data = Object.fromEntries(names.map((name, i) => [name, files[i]]));
        data.open5eStatus = {};
        // Preserve local mechanics; only allow an API entry into the builder
        // when its name matches an existing SRD 5.2.1 validated local entry.
        await Promise.all(["species", "classes", "backgrounds"].map(async category => {
            try {
                const entries = await getCollection(category);
                const matched = {};
                for (const name of Object.keys(data[category])) {
                    const entry = matchingItem(entries, name);
                    if (entry) {
                        matched[name] = {
                            ...data[category][name],
                            open5e: entry
                        };
                    }
                }
                if (Object.keys(matched).length === 0) {
                    data.open5eStatus[category] = "No matching API entries; local SRD backup in use";
                } else {
                    // Do not drop locally validated choices if the API is incomplete.
                    Object.assign(data[category], matched);
                    data.open5eStatus[category] =
                        Object.keys(matched).length + " entries enriched by Open5e";
                }
            } catch (error) {
                console.warn("Open5e " + category + " fallback:", error);
                data.open5eStatus[category] = "Offline: local SRD backup in use";
            }
        }));
        return data;
    }

    // Show Open5e reference entries, including structured feat benefits.
    // Text is inserted with textContent to avoid executing API-provided markup.
    function appendText(parent, tag, value) {
        if (value === undefined || value === null || value === "") return;
        const element = document.createElement(tag);
        element.textContent = String(value);
        parent.append(element);
    }

    function showReference(item, category, container) {
        container.replaceChildren();
        appendText(container, "h3", item.name);
        if (item.type && category === "feats") {
            appendText(container, "p", "Feat type: " + item.type);
        }
        if (item.prerequisite) {
            appendText(container, "p", "Prerequisite: " + item.prerequisite);
        }
        if (item.has_prerequisite && !item.prerequisite) {
            appendText(container, "p", "This feat has a prerequisite; check the source rules.");
        }
        if (item.desc || item.description) {
            appendText(container, "p", safeDescription(item));
        }
        if (category === "feats") {
            if (Array.isArray(item.benefits) && item.benefits.length) {
                appendText(container, "h4", "Feat Benefits");
                const list = document.createElement("ul");
                for (const benefit of item.benefits) {
                    const line = typeof benefit === "string"
                        ? benefit : [benefit.name, benefit.desc || benefit.description]
                            .filter(Boolean).join(": ");
                    if (line) appendText(list, "li", line);
                }
                container.append(list);
            } else {
                appendText(container, "p", "No separate benefits were supplied by Open5e for this feat. Check its description.");
            }
        }
        if (category === "equipment") {
            if (item.category) appendText(container, "p", "Category: " + (item.category.name || item.category));
            if (item.cost !== undefined && item.cost !== null) appendText(container, "p", "Cost: " + item.cost);
            if (item.weight !== undefined && item.weight !== null) appendText(container, "p", "Weight: " + item.weight);
            if (item.weapon) {
                const w = item.weapon;
                if (w.damage_dice) appendText(container, "p", "Damage: " + w.damage_dice + (w.damage_type?.name ? " " + w.damage_type.name : ""));
                if (Array.isArray(w.properties) && w.properties.length) {
                    appendText(container, "h4", "Weapon Properties");
                    const list = document.createElement("ul");
                    for (const property of w.properties) {
                        appendText(list, "li", [property.property?.name, property.detail].filter(Boolean).join(": "));
                    }
                    container.append(list);
                }
            }
            if (item.armor) {
                const a = item.armor;
                if (a.ac_display || a.ac_base) appendText(container, "p", "Armor Class: " + (a.ac_display || a.ac_base));
            }
        }
    }

    async function attachReference(selectId, category, containerId) {
        const select = document.getElementById(selectId);
        const container = document.getElementById(containerId);
        if (!select || !container) return;
        container.textContent = "Loading " + category + "...";
        try {
            const items = await getCollection(category);
            select.replaceChildren(new Option("Choose " + category, ""));
            for (const item of items) select.add(new Option(item.name, item.key || item.name));
            select.addEventListener("change", () => {
                container.replaceChildren();
                const item = items.find(entry => (entry.key || entry.name) === select.value);
                if (item) showReference(item, category, container);
            });
            container.textContent = items.length
                ? items.length + " SRD 2024 entries loaded. Select one to see details."
                : "No matching SRD 2024 entries returned by Open5e.";
        } catch (error) {
            container.textContent = "Open5e unavailable: " + error.message;
            console.warn(error);
        }
    }

    // Make functions available to other JS files.
    window.Open5e = {
        getCollection,
        matchingItem,
        attachDetails,
        loadCharacterData,
        attachReference
    };

})();
