'use strict';
'require view';
'require ui';
'require fs';
'require form';
'require rpc';
'require tools.widgets as widgets';

//	[Widget, Option, Title, Description, {Param: 'Value'}],
const startupConf = [
	[form.Flag, 'stdout', _('Log stdout')],
	[form.Flag, 'stderr', _('Log stderr')],
	[widgets.UserSelect, 'user', _('Run daemon as user')],
	[widgets.GroupSelect, 'group', _('Run daemon as group')],
	[form.Flag, 'respawn', _('Respawn when crashed')],
	[form.DynamicList, 'env', _('Environment variable'), _('OS environments pass to frp for config file template, see %s'.format(`<a href="https://github.com/fatedier/frp#configuration-file-template">frp README</a>`)), {placeholder: 'ENV_NAME=value'}],
	[form.DynamicList, 'conf_inc', _('Additional configs'), _('Config files include in temporary config file'), {placeholder: '/etc/frp/frps.d/frps_full.toml'}]
];

const commonConf = [
	[form.Flag, 'enabled', _('Enable'), _('Enable or disable the frp server service.'), {datatype: 'bool', rmempty: false}],
	[form.Value, 'bind_addr', _('Bind address'), _('BindAddr specifies the address that the server binds to.<br />By default, this value is "0.0.0.0".'), {datatype: 'ipaddr', rmempty: false}],
	[form.Value, 'bind_port', _('Bind port'), _('BindPort specifies the port that the server listens on.<br />By default, this value is 7000.'), {datatype: 'port', rmempty: false}],
	[form.Value, 'kcp_bind_port', _('KCP bind port'), _('BindKcpPort specifies the KCP port that the server listens on. If this value is 0, the server will not listen for KCP connections.<br />By default, this value is 0.'), {datatype: 'port', rmempty: false}],
	[form.Value, 'quic_bind_port', _('QUIC bind port'), _('BindQuicPort specifies the QUIC port that the server listens on. If this value is 0, the server will not listen for QUIC connections.<br />By default, this value is 0.'), {datatype: 'port', rmempty: false}],
	[form.Value, 'proxy_bind_addr', _('Proxy bind address'), _('ProxyBindAddr specifies the address that the proxy binds to. This value may be the same as BindAddr.<br />By default, this value is "0.0.0.0".'), {datatype: 'ipaddr', rmempty: false}],
	[form.Value, 'vhost_http_port', _('Vhost HTTP port'), _('VhostHttpPort specifies the port that the server listens for HTTP Vhost requests. If this value is 0, the server will not listen for HTTP requests.<br />By default, this value is 0.'), {datatype: 'port', rmempty: false}],
	[form.Value, 'vhost_https_port', _('Vhost HTTPS port'), _('VhostHttpsPort specifies the port that the server listens for HTTPS Vhost requests. If this value is 0, the server will not listen for HTTPS requests.<br />By default, this value is 0.'), {datatype: 'port', rmempty: false}],
	[form.Value, 'vhost_http_timeout', _('Vhost HTTP timeout'), _('VhostHttpTimeout specifies the response header timeout for the Vhost HTTP server, in seconds.<br />By default, this value is 60.'), {datatype: 'uinteger', rmempty: false}],
	[form.Value, 'dashboard_addr', _('Dashboard address'), _('DashboardAddr specifies the address that the dashboard binds to.<br />By default, this value is "0.0.0.0".'), {datatype: 'ipaddr', rmempty: false}],
	[form.Value, 'dashboard_port', _('Dashboard port'), _('DashboardPort specifies the port that the dashboard listens on. If this value is 0, the dashboard will not be started.<br />By default, this value is 0.'), {datatype: 'port', rmempty: false}],
	[form.Value, 'dashboard_user', _('Dashboard user'), _('DashboardUser specifies the username that the dashboard will use for login.<br />By default, this value is "admin".'), {rmempty: false}],
	[form.Value, 'dashboard_pwd', _('Dashboard password'), _('DashboardPwd specifies the password that the dashboard will use for login.<br />By default, this value is "admin".'), {password: true, rmempty: false}],
	[form.Flag, 'dashboard_tls_mode', _('Dashboard TLS mode'), _('Enable or disable TLS encryption for the dashboard. When enabled, HTTPS is used for secure communication.'), {datatype: 'bool', rmempty: false}],
	[form.Value, 'dashboard_tls_cert_file', _('Dashboard TLS certificate'), _('Dashboard TLS Cert File specifies the path to the TLS certificate file for enabling HTTPS access.<br />Required if HTTPS is enabled.'), {datatype: 'filepath', rmempty: false}],
    [form.Value, 'dashboard_tls_key_file', _('Dashboard TLS private key'), _('Dashboard TLS Key File specifies the path to the TLS private key file for enabling HTTPS access.<br />Required if HTTPS is enabled.'), {datatype: 'filepath', rmempty: false}],
	[form.Value, 'assets_dir', _('Assets dir'), _('AssetsDir specifies the local directory that the dashboard will load resources from. If this value is "", assets will be loaded from the bundled executable using statik.<br />By default, this value is "".'), {rmempty: false}],
	[form.Value, 'log_file', _('Log file'), _('LogFile specifies a file where logs will be written to. This value will only be used if LogWay is set appropriately.<br />By default, this value is "console".'), {rmempty: false}],
	[form.ListValue, 'log_level', _('Log level'), _('LogLevel specifies the minimum log level. Valid values are "trace", "debug", "info", "warn", and "error".<br />By default, this value is "info".'), {values: ['trace', 'debug', 'info', 'warn', 'error'], rmempty: false}],
	[form.Value, 'log_max_days', _('Log max days'), _('LogMaxDays specifies the maximum number of days to store log information before deletion. This is only used if LogWay == "file".<br />By default, this value is 0.'), {datatype: 'uinteger', rmempty: false}],
	[form.Flag, 'disable_log_color', _('Disable log color'), _('DisableLogColor disables log colors when LogWay == "console" when set to true.<br />By default, this value is false.'), {datatype: 'bool', default: 'true', optional: false, rmempty: false}],
	[form.ListValue, 'auth_method', _('Authentication method'), _('Auth.method specifies how frps authenticates clients. Token is the default method. OIDC requires matching client settings.'), {values: ['token', 'oidc'], default: 'token', rmempty: false}],
	[form.Value, 'token', _('Token'), _('Auth.token specifies the authorization token used to authenticate keys received from clients. Clients must have a matching token to be authorized to use the server.<br />By default, this value is "".'), {rmempty: false, depends: {auth_method: 'token'}, retain: true}],
	[form.Value, 'oidc_issuer', _('OIDC issuer'), _('Auth.oidc.issuer specifies the issuer URL used to verify OIDC tokens.'), {rmempty: false, depends: {auth_method: 'oidc'}, retain: true}],
	[form.Value, 'oidc_audience', _('OIDC audience'), _('Auth.oidc.audience specifies the audience claim expected in OIDC tokens.'), {rmempty: false, depends: {auth_method: 'oidc'}, retain: true}],
	[form.Value, 'subdomain_host', _('Subdomain host'), _('SubDomainHost specifies the domain that will be attached to sub-domains requested by the client when using Vhost proxying. For example, if this value is set to "frps.com" and the client requested the subdomain "test", the resulting URL would be "test.frps.com".<br />By default, this value is "".'), {rmempty: false}],
	[form.Flag, 'tls_force', _('Force TLS'), _('Only accept clients that connect with TLS.'), {datatype: 'bool', rmempty: false}],
	[form.Value, 'tls_cert_file', _('TLS certificate'), _('Certificate presented to clients. It is needed when clients verify the server.<br />By default, a self-signed certificate is generated.'), {datatype: 'filepath', rmempty: false}],
	[form.Value, 'tls_key_file', _('TLS private key'), undefined, {datatype: 'filepath', rmempty: false}],
	[form.Value, 'tls_trusted_ca_file', _('Trusted CA file'), _('Only accept clients with a certificate signed by this CA.'), {datatype: 'filepath', rmempty: false}],
	[form.Flag, 'tcp_mux', _('TCP mux'), _('TcpMux toggles TCP stream multiplexing. This allows multiple requests from a client to share a single TCP connection.<br />By default, this value is true.'), {datatype: 'bool', default: 'true', optional: false, rmempty: false}],
	[form.Value, 'custom_404_page', _('Custom 404 page'), _('Custom404Page specifies a path to a custom 404 page to display. If this value is "", a default page will be displayed.<br />By default, this value is "".'), {rmempty: false}],
	[form.Value, 'allow_ports', _('Allow ports'), _('AllowPorts specifies a set of ports that clients are able to proxy to. If the length of this value is 0, all ports are allowed.<br />By default, this value is an empty set.'), {rmempty: false, placeholder: '2000-3000,3001'}],
	[form.Value, 'max_ports_per_client', _('Max ports per client'), _('MaxPortsPerClient specifies the maximum number of ports a single client may proxy to. If this value is 0, no limit will be applied.<br />By default, this value is 0.'), {datatype: 'uinteger', rmempty: false}],
	[form.Value, 'heartbeat_timeout', _('Heartbeat timeout'), _('HeartBeatTimeout specifies the maximum time to wait for a heartbeat before terminating the connection. It is not recommended to change this value.<br />By default, this value is 90.'), {datatype: 'uinteger', rmempty: false}],
	[form.DynamicList, '_', _('Additional settings'), _('This list can be used to specify some additional parameters which have not been included in this LuCI.'), {placeholder: 'Key-A=Value-A'}]
];

const metricsConf = [
	[form.Value, 'metrics_port', _('Metrics port'), _('Port of the separate listener for health checks (/healthz) and metrics (/metrics). It is disabled when this value is empty or 0.'), {datatype: 'port', placeholder: '0'}],
	[form.Value, 'metrics_addr', _('Metrics address'), _('Address that the metrics listener binds to.<br />By default, this value is "127.0.0.1".'), {datatype: 'ipaddr', placeholder: '127.0.0.1'}],
	[form.Value, 'metrics_user', _('Metrics user'), _('Username that protects metrics and profiling. Health checks stay anonymous.')],
	[form.Value, 'metrics_pwd', _('Metrics password'), undefined, {password: true}],
	[form.Flag, 'metrics_pprof_enable', _('Enable profiling'), _('Serve Go pprof handlers on the metrics listener.'), {datatype: 'bool'}],
	[form.Value, 'metrics_tls_cert_file', _('Metrics TLS certificate'), _('Set both the certificate and the private key to serve metrics over HTTPS.'), {datatype: 'file'}],
	[form.Value, 'metrics_tls_key_file', _('Metrics TLS private key'), undefined, {datatype: 'file'}],
];

function runSyncAction(command, action, message) {
	return fs.exec(command, [action]).then(function(res) {
		if (!res || res.code !== 0)
			throw new Error((res && res.stderr) || _('Synchronization failed'));

		ui.addNotification(null, E('p', {}, message));
		return null;
	}).catch(function(err) {
		ui.addNotification(null, E('p', {}, _('Synchronization failed: %s').format(err && err.message ? err.message : err)));
		throw err;
	});
}

function pullToml() {
	return runSyncAction('/etc/init.d/frps', 'pull', _('Imported TOML into UCI')).then(function() {
		location.reload();
	});
}

function pushToml() {
	return runSyncAction('/etc/init.d/frps', 'push', _('Exported UCI to TOML')).then(function() {
		location.reload();
	});
}

function getOptionValue(option, sectionId) {
	if (!option)
		return null;

	const formValue = option.formvalue(sectionId);
	return formValue != null && formValue !== '' ? formValue : option.cfgvalue(sectionId);
}

function openDashboard(portOption, tlsOption) {
	const port = getOptionValue(portOption, 'common');

	if (!port || port === '0') {
		ui.addNotification(null, E('p', {}, _('Dashboard port is not configured')));
		return;
	}

	const tlsEnabled = getOptionValue(tlsOption, 'common') === 'true';
	const url = new URL(window.location.href);

	url.protocol = tlsEnabled ? 'https:' : 'http:';
	url.port = String(port);
	url.pathname = '/';
	url.search = '';
	url.hash = '';

	window.open(url.toString(), '_blank', 'noopener,noreferrer');
}

function setParams(o, params) {
	if (!params) return;
	for (let key in params) {
		let val = params[key];
		if (key === 'values') {
			for (let v of val) {
				let args = v;
				if (!Array.isArray(args))
					args = [args];
				o.value.apply(o, args);
			}
		} else if (key === 'depends') {
			if (!Array.isArray(val))
				val = [val];
			for (let v of val) {
				let args = v;
				if (!Array.isArray(args))
					args = [args];
				o.depends.apply(o, args);
			}
		} else {
			o[key] = params[key];
		}
	}
	if (params['datatype'] === 'bool') {
		o.enabled = 'true';
		o.disabled = 'false';
	}
}

function defTabOpts(s, t, opts, params) {
	for (let opt of opts) {
		const o = s.taboption(t, opt[0], opt[1], opt[2], opt[3]);
		setParams(o, opt[4]);
		setParams(o, params);
	}
}

function defOpts(s, opts, params) {
	for (let opt of opts) {
		const o = s.option(opt[0], opt[1], opt[2], opt[3]);
		setParams(o, opt[4]);
		setParams(o, params);
	}
}

const callServiceList = rpc.declare({
	object: 'service',
	method: 'list',
	params: ['name'],
	expect: { '': {} }
});

function getServiceStatus() {
	return L.resolveDefault(callServiceList('frps'), {}).then(function (res) {
		try {
			const service = (res && res.frps) || (res && res.result && res.result[1] && res.result[1].frps);
			const instances = service && service.instances ? service.instances : {};
			for (const name in instances) {
				if (instances[name] && instances[name].running)
					return true;
			}
		} catch (e) { }
		return false;
	});
}

function renderStatus(isRunning) {
	const spanTemp = '<em><span style="color:%s"><strong>%s %s</strong></span></em>';

	if (isRunning)
		return String.format(spanTemp, 'green', _("frp Server"), _("RUNNING"));

	return String.format(spanTemp, 'red', _("frp Server"), _("NOT RUNNING"));
}

return view.extend({
	render() {
		let m, s, o;

		m = new form.Map('frps', _('frp Server'));

		s = m.section(form.NamedSection, '_status');
		s.anonymous = true;
		s.render = function (section_id) {
			const statusNode = E('p', { id: 'service_status', style: 'margin:0' }, _('Collecting data ...'));
			const actionsNode = E('div', { id: 'service_actions' });

			L.Poll.add(function () {
				return L.resolveDefault(getServiceStatus()).then(function(res) {
					statusNode.innerHTML = renderStatus(res);

					actionsNode.replaceChildren();

					if (res) {
						actionsNode.appendChild(E('button', {
							type: 'button',
							'class': 'btn cbi-button cbi-button-action',
							'click': ui.createHandlerFn(null, () => openDashboard(dashboardPortOption, dashboardTlsOption))
						}, [_('Open Web UI')]));
					}
				});
			});

			return E('div', { class: 'cbi-map' },
				E('fieldset', { class: 'cbi-section'}, [
					E('div', {
						style: 'display:flex;align-items:center;gap:.5rem;flex-wrap:wrap;'
					}, [
						statusNode,
						actionsNode
					])
				])
			);
		}

		s = m.section(form.NamedSection, 'common', 'conf');
		s.dynamic = true;

		s.tab('common', _('Common settings'));
		s.tab('metrics', _('Metrics settings'));
		s.tab('init', _('Startup settings'));

		defTabOpts(s, 'common', commonConf, {optional: true});
		defTabOpts(s, 'metrics', metricsConf, {optional: true});

		const dashboardPortOption = s.getOption('dashboard_port');
		const dashboardTlsOption = s.getOption('dashboard_tls_mode');

		let sync = m.section(form.TypedSection, '_sync');
		sync.anonymous = true;
		sync.render = function() {
			return E('div', { 'class': 'cbi-section' }, [
				E('h3', {}, [_('Configuration sync')]),
				E('div', { 'class': 'cbi-value' }, [
					E('label', { 'class': 'cbi-value-title' }, [_('Sync actions')]),
					E('div', { 'class': 'cbi-value-field' }, [
						E('button', {
							type: 'button',
							'class': 'btn cbi-button cbi-button-action important',
							'click': ui.createHandlerFn(null, () => pullToml())
						}, [_('Import TOML')]),
						' ',
						E('button', {
							type: 'button',
							'class': 'btn cbi-button cbi-button-action important',
							'click': ui.createHandlerFn(null, () => pushToml())
						}, [_('Export TOML')])
					])
				])
			]);
		};

		o = s.taboption('init', form.SectionValue, 'init', form.TypedSection, 'init', _('Startup settings'));
		s = o.subsection;
		s.anonymous = true;
		s.dynamic = true;

		defOpts(s, startupConf);

		return m.render();
	}
});
