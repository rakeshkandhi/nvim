// Extras for live-preview.nvim's Markdown page, loaded between
// markdown-it.min.js and the plugin's main.js:
//   * GitHub alerts (> [!NOTE] ...) and task lists (- [x] ...), emitting the
//     class names the bundled github-markdown.css already styles. Wrapping
//     the markdown-it factory makes the instance main.js creates use them.
//   * A font wait before Mermaid renders (see the end of the file).

const ALERT_RE = /^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\][ \t]*(?:\n|$)/i;
const TASK_RE = /^\[([ xX])\][ \t]+/;

function gfmAlerts(md) {
	// Runs before inline parsing so the marker is stripped from raw content.
	md.core.ruler.after("block", "gfm_alerts", (state) => {
		const tokens = state.tokens;
		for (let i = 0; i < tokens.length; i++) {
			const open = tokens[i];
			if (open.type !== "blockquote_open") continue;
			const inline = tokens[i + 2];
			if (tokens[i + 1]?.type !== "paragraph_open" || inline?.type !== "inline") continue;
			const match = inline.content.match(ALERT_RE);
			if (!match) continue;

			const kind = match[1].toLowerCase();
			inline.content = inline.content.slice(match[0].length);
			if (inline.content === "") {
				// Marker sat alone on its line: drop the now-empty paragraph.
				tokens.splice(i + 1, 3);
			}

			const close = tokens.findIndex(
				(t, j) => j > i && t.type === "blockquote_close" && t.level === open.level,
			);
			open.tag = tokens[close].tag = "div";
			open.attrSet("class", `markdown-alert markdown-alert-${kind}`);

			const title = new state.Token("html_block", "", 0);
			title.content = `<p class="markdown-alert-title">${kind[0].toUpperCase()}${kind.slice(1)}</p>\n`;
			tokens.splice(i + 1, 0, title);
		}
	});
}

function gfmTaskLists(md) {
	md.core.ruler.push("gfm_task_lists", (state) => {
		const tokens = state.tokens;
		for (let i = 2; i < tokens.length; i++) {
			const inline = tokens[i];
			const item = tokens[i - 2];
			if (inline.type !== "inline" || item.type !== "list_item_open") continue;
			const first = inline.children[0];
			const match = first?.type === "text" && first.content.match(TASK_RE);
			if (!match) continue;

			first.content = first.content.slice(match[0].length);
			const box = new state.Token("html_inline", "", 0);
			const checked = match[1] === " " ? "" : " checked";
			box.content = `<input type="checkbox" class="task-list-item-checkbox" disabled${checked}> `;
			inline.children.unshift(box);

			item.attrJoin("class", "task-list-item");
			for (let j = i - 3; j >= 0; j--) {
				const list = tokens[j];
				if (list.level === item.level - 1 && /_list_open$/.test(list.type)) {
					list.attrJoin("class", "contains-task-list");
					break;
				}
			}
		}
	});
}

const livepreview_markdownit = window.markdownit;
window.markdownit = (...args) => livepreview_markdownit(...args).use(gfmAlerts).use(gfmTaskLists);

// Mermaid sizes each label box from the text it measures while rendering.
// On page load that runs before fonts settle, so boxes come out ~15% too
// narrow and labels clip; wait for fonts before every render.
const livepreview_mermaidRun = mermaid.run.bind(mermaid);
mermaid.run = async (...args) => {
	await document.fonts.ready;
	return livepreview_mermaidRun(...args);
};
