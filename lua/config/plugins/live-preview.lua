-- Browser Markdown preview (Mermaid, KaTeX, scroll sync) served by a pure-Lua
-- local server; no Node/Deno runtime needed. Markdown re-renders as you type.

-- Fixes to the plugin's Markdown page (full-width layout, GitHub alerts, task-list checkboxes,
-- clipped Mermaid labels; see assets/livepreview-extras.js), injected right
-- after markdown-it loads so the plugin itself stays unpatched across
-- updates. Sent as a data: URL since the server only serves the plugin's own
-- static files.
local template = require("livepreview.template")
local plugin_md2html = template.md2html
local markdown_it_tag = "<script defer src='/live%-preview%.nvim/static/markdown/markdown%-it%.min%.js'></script>"
local extras_js = table.concat(vim.fn.readfile(vim.fn.stdpath("config") .. "/assets/livepreview-extras.js"), "\n")
local extras_tag = '<script defer src="data:text/javascript;base64,'
	.. vim.base64.encode(extras_js)
	.. '"></script>'
	-- Use the full window width like VS Code's preview, instead of
	-- github-markdown.css's centred 980px column.
	.. "<style>.markdown-body { max-width: none; margin: 0; padding: 32px 48px; }</style>"

template.md2html = function(md)
	-- A function replacement inserts the tag verbatim (a string one treats `%` as an escape).
	local html, injected = plugin_md2html(md):gsub(markdown_it_tag, function(tag)
		return tag .. extras_tag
	end, 1)
	if injected == 0 then
		vim.notify_once(
			"live-preview: markdown-it tag changed upstream; preview extras (layout, alerts, task lists, Mermaid fix) disabled",
			vim.log.levels.WARN
		)
	end
	return html
end

-- The server's ETag covers only the Markdown file and the plugin's template,
-- so after the extras change a browser would get 304 and keep the old page.
-- Mix in a hash of the extras. Must run before livepreview.server.handler
-- loads (on :LivePreview), since it keeps its own reference to generate().
local etag = require("livepreview.server.utils.etag")
local plugin_etag = etag.generate
local extras_hash = vim.fn.sha256(extras_tag):sub(1, 12)
etag.generate = function(file_path)
	local tag = plugin_etag(file_path)
	return tag and (tag .. "-" .. extras_hash)
end

vim.keymap.set("n", "<leader>mp", "<cmd>LivePreview start<cr>", { desc = "Markdown Preview (browser)" })
vim.keymap.set("n", "<leader>mc", "<cmd>LivePreview close<cr>", { desc = "Markdown Preview Close" })
