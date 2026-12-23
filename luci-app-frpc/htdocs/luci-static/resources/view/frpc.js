'use strict';
'require view';
'require ui';
'require fs';
'require form';
'require rpc';
'require uci';
'require tools.widgets as widgets';

//	[Widget, Option, Title, Description, {Param: 'Value'}],
const startupConf = [
	[form.Flag, 'stdout', _('Log stdout')],
	[form.Flag, 'stderr', _('Log stderr')],
	[widgets.UserSelect, 'user', _('Run daemon as user')],
	[widgets.GroupSelect, 'group', _('Run daemon as group')],
	[form.Flag, 'respawn', _('Respawn when crashed')],
	[form.DynamicList, 'env', _('Environment variable'), _('OS environments pass to frp for config file template, see %s.'.format('<a href="https://github.com/fatedier/frp#configuration-file-template">frp README</a>')), {placeholder: 'ENV_NAME=value'}],
	[form.DynamicList, 'conf_inc', _('Additional configs'), _('Config files include in temporary config file'), {placeholder: '/etc/frp/frpc.d/frpc_full.toml'}]
];

const commonConf = [
	[form.Flag, 'enabled', _('Enable'), _('Enable or disable the frp client service.'), {datatype: 'bool', rmempty: false}],
	[form.Value, 'server_addr', _('Server address'), _('ServerAddr specifies the address of the server to connect to.<br />By default, this value is "127.0.0.1".'), {datatype: 'host', rmempty: false}],
	[form.Value, 'server_port', _('Server port'), _('ServerPort specifies the port to connect to the server on.<br />By default, this value is 7000.'), {datatype: 'port', rmempty: false}],
	[form.Value, 'http_proxy', _('HTTP proxy'), _('HttpProxy specifies a proxy address to connect to the server through. If this value is "", the server will be connected to directly.<br />By default, this value is read from the "http_proxy" environment variable.'), {rmempty: false}],
	[form.Value, 'log_file', _('Log file'), _('LogFile specifies a file where logs will be written to. This value will only be used if LogWay is set appropriately.<br />By default, this value is "console".'), {rmempty: false}],
	[form.ListValue, 'log_level', _('Log level'), _('LogLevel specifies the minimum log level. Valid values are "trace", "debug", "info", "warn", and "error".<br />By default, this value is "info".'), {values: ['trace', 'debug', 'info', 'warn', 'error'], rmempty: false}],
	[form.Value, 'log_max_days', _('Log max days'), _('LogMaxDays specifies the maximum number of days to store log information before deletion. This is only used if LogWay == "file".<br />By default, this value is 0.'), {datatype: 'uinteger', rmempty: false}],
	[form.Flag, 'disable_log_color', _('Disable log color'), _('DisableLogColor disables log colors when LogWay == "console" when set to true.'), {datatype: 'bool', optional: false, rmempty: false}],
	[form.ListValue, 'auth_method', _('Authentication method'), _('Auth.method specifies how frpc authenticates with frps. Token is the default method. OIDC requires matching server settings.'), {values: ['token', 'oidc'], default: 'token', rmempty: false}],
	[form.Value, 'token', _('Token'), _('Auth.token specifies the authorization token used to create keys to be sent to the server. The server must have a matching token for authorization to succeed. <br />By default, this value is "".'), {rmempty: false, depends: {auth_method: 'token'}, retain: true}],
	[form.Value, 'oidc_client_id', _('OIDC client ID'), _('Auth.oidc.clientID specifies the OIDC client identifier used to request tokens from the identity provider.'), {rmempty: false, depends: {auth_method: 'oidc'}, retain: true}],
	[form.Value, 'oidc_client_secret', _('OIDC client secret'), _('Auth.oidc.clientSecret specifies the OIDC client secret used to request tokens from the identity provider.'), {password: true, rmempty: false, depends: {auth_method: 'oidc'}, retain: true}],
	[form.Value, 'oidc_audience', _('OIDC audience'), _('Auth.oidc.audience specifies the audience claim expected by the identity provider.'), {rmempty: false, depends: {auth_method: 'oidc'}, retain: true}],
	[form.Value, 'oidc_token_endpoint_url', _('OIDC token endpoint URL'), _('Auth.oidc.tokenEndpointURL specifies the token endpoint used to obtain OIDC tokens.'), {rmempty: false, depends: {auth_method: 'oidc'}, retain: true}],
	[form.Value, 'admin_addr', _('Admin address'), _('AdminAddr specifies the address that the admin server binds to.<br />By default, this value is "0.0.0.0".'), {datatype: 'ipaddr', rmempty: false}],
	[form.Value, 'admin_port', _('Admin port'), _('AdminPort specifies the port for the admin server to listen on. If this value is 0, the admin server will not be started.<br />By default, this value is 0.'), {datatype: 'port', rmempty: false}],
	[form.Value, 'admin_user', _('Admin user'), _('AdminUser specifies the username that the admin server will use for login.<br />By default, this value is "admin".'), {rmempty: false}],
	[form.Value, 'admin_pwd', _('Admin password'), _('AdminPwd specifies the password that the admin server will use for login.<br />By default, this value is "admin".'), {password: true, rmempty: false}],
	[form.Value, 'assets_dir', _('Assets dir'), _('AssetsDir specifies the local directory that the admin server will load resources from. If this value is "", assets will be loaded from the bundled executable using statik.<br />By default, this value is "".'), {rmempty: false}],
	[form.Flag, 'tcp_mux', _('TCP mux'), _('TcpMux toggles TCP stream multiplexing. This allows multiple requests from a client to share a single TCP connection. If this value is true, the server must have TCP multiplexing enabled as well.<br />By default, this value is true.'), {datatype: 'bool', optional: false, rmempty: false}],
	[form.Value, 'user', _('User'), _('User specifies a prefix for proxy names to distinguish them from other clients. If this value is not "", proxy names will automatically be changed to "{user}.{proxy_name}".<br />By default, this value is "".'), {rmempty: false}],
	[form.Flag, 'login_fail_exit', _('Exit when login fail'), _('LoginFailExit controls whether or not the client should exit after a failed login attempt. If false, the client will retry until a login attempt succeeds.<br />By default, this value is true.'), {datatype: 'bool', optional: false, rmempty: false}],
	[form.ListValue, 'protocol', _('Protocol'), _('Protocol specifies the protocol to use when interacting with the server. Valid values are "tcp", "kcp", "quic" and "websocket".<br />By default, this value is "tcp".'), {values: ['tcp', 'kcp', 'quic', 'websocket', 'wss'], rmempty: false}],
	[form.ListValue, 'wire_protocol', _('Wire protocol'), _('Message protocol used between frpc and frps. "v2" encrypts the control channel with AEAD and needs frps 0.69.0 or later.<br />By default, this value is "v1".'), {values: ['v1', 'v2'], default: 'v1', rmempty: false}],
	[form.Flag, 'tls_enable', _('TLS'), _('TLS Enable specifies whether or not TLS should be used when communicating with the server.'), {datatype: 'bool', rmempty: false}],
	[form.Flag, 'tls_use_system_ca', _('Verify with system CAs'), _('Verify the server certificate using the system CA certificates. Without this option or a trusted CA file, the server certificate is not verified.'), {datatype: 'bool', depends: [{tls_enable: 'true'}, {protocol: 'wss'}], retain: true}],
	[form.Value, 'tls_trusted_ca_file', _('Trusted CA file'), _('CA certificate used to verify the server. It is added to the system CAs when both are used.'), {datatype: 'file', depends: [{tls_enable: 'true'}, {protocol: 'wss'}], retain: true}],
	[form.Value, 'tls_server_name', _('TLS server name'), _('Server name expected in the server certificate.<br />By default, this value is the server address.'), {datatype: 'hostname', depends: [{tls_enable: 'true'}, {protocol: 'wss'}], retain: true}],
	[form.Value, 'tls_cert_file', _('TLS certificate'), _('Client certificate, needed when the server verifies clients.'), {datatype: 'file', depends: [{tls_enable: 'true'}, {protocol: 'wss'}], retain: true}],
	[form.Value, 'tls_key_file', _('TLS private key'), undefined, {datatype: 'file', depends: [{tls_enable: 'true'}, {protocol: 'wss'}], retain: true}],
	[form.Value, 'heartbeat_interval', _('Heartbeat interval'), _('HeartBeatInterval specifies at what interval heartbeats are sent to the server, in seconds. It is not recommended to change this value.<br />By default, this value is 30.'), {datatype: 'uinteger', rmempty: false}],
	[form.Value, 'heartbeat_timeout', _('Heartbeat timeout'), _('HeartBeatTimeout specifies the maximum allowed heartbeat response delay before the connection is terminated, in seconds. It is not recommended to change this value.<br />By default, this value is 90.'), {datatype: 'uinteger', rmempty: false}],
	[form.Flag, 'store_enable', _('Store'), _('Enable the `store` section for frpc runtime state persistence.'), {datatype: 'bool', rmempty: false}],
	[form.Value, 'store_path', _('Store path'), _('Path specifies where frpc stores runtime state when the `store` section is enabled.<br />By default, this value is "/etc/frpc/frpc_store.json".'), {datatype: 'file', rmempty: false, depends: {store_enable: 'true'}, retain: true, placeholder: '/etc/frpc/frpc_store.json', default: '/etc/frpc/frpc_store.json'}],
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

// frpc refuses to start when two proxies, or two visitors, share a name.
function validateProxyName(section_id, value) {
	const isVisitor = this.section.formvalue(section_id, 'role') === 'visitor';
	const duplicate = uci.sections('frpc', 'conf').some((conf) =>
		conf['.name'] !== section_id && conf['.name'] !== 'common' &&
		conf.name === value && (conf.role === 'visitor') === isVisitor);

	return duplicate ? _('This name is already used by another proxy') : true;
}

const baseProxyConf = [
	[form.Value, 'name', _('Proxy name'), undefined, {rmempty: false, optional: false, validate: validateProxyName}],
	[form.ListValue, 'type', _('Proxy type'), _('ProxyType specifies the type of this proxy. Valid values include "tcp", "udp", "http", "https", "stcp" and "xtcp".<br />By default, this value is "tcp".'), {values: ['tcp', 'udp', 'http', 'https', 'stcp', 'sudp', 'xtcp']}],
	[form.Flag, 'use_encryption', _('Encryption'), _('UseEncryption controls whether or not communication with the server will be encrypted. Encryption is done using the tokens supplied in the server and client configuration.<br />By default, this value is false.'), {datatype: 'bool'}],
	[form.Flag, 'use_compression', _('Compression'), _('UseCompression controls whether or not communication with the server will be compressed.<br />By default, this value is false.'), {datatype: 'bool'}],
	[form.Value, 'local_ip', _('Local IP'), _('LocalIp specifies the IP address or host name to proxy to.'), {datatype: 'host'}],
	[form.Value, 'local_port', _('Local port'), _('LocalPort specifies the port to proxy to.'), {datatype: 'port'}],
];

const bindInfoConf = [
	[form.Value, 'remote_port', _('Remote port'), _('If remote_port is 0, frps will assign a random port for you'), {datatype: 'port'}]
];

const domainConf = [
	[form.Value, 'custom_domains', _('Custom domains')],
	[form.Value, 'subdomain', _('Subdomain')],
];

const httpProxyConf = [
	[form.Value, 'locations', _('Locations')],
	[form.Value, 'http_user', _('HTTP user')],
	[form.Value, 'http_pwd', _('HTTP password')],
	[form.Value, 'host_header_rewrite', _('Host header rewrite')],
	// [form.Value, 'headers', _('Headers')], // FIXME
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
	return runSyncAction('/etc/init.d/frpc', 'pull', _('Imported TOML into UCI')).then(function() {
		location.reload();
	});
}

function pushToml() {
	return runSyncAction('/etc/init.d/frpc', 'push', _('Exported UCI to TOML')).then(function() {
		location.reload();
	});
}

function getOptionValue(option, sectionId) {
	if (!option)
		return null;

	const formValue = option.formvalue(sectionId);
	return formValue != null && formValue !== '' ? formValue : option.cfgvalue(sectionId);
}

function openAdminUI(portOption) {
	const port = getOptionValue(portOption, 'common');

	if (!port || port === '0') {
		ui.addNotification(null, E('p', {}, _('Admin port is not configured')));
		return;
	}

	const url = new URL(window.location.href);
	url.protocol = 'http:';
	url.port = String(port);
	url.pathname = '/';
	url.search = '';
	url.hash = '';

	window.open(url.toString(), '_blank', 'noopener,noreferrer');
}

const stcpProxyConf = [
	[form.ListValue, 'role', _('Role'), undefined, {values: ['server', 'visitor']}],
	[form.Value, 'server_name', _('Server name'), undefined, {depends: [{role: 'visitor'}]}],
	[form.Value, 'server_user', _('Server user'), _('User of the frpc that provides the proxy.<br />By default, this value is the user of this frpc.'), {depends: [{role: 'visitor'}]}],
	[form.Value, 'allow_users', _('Allowed users'), _('Comma-separated users that may visit this proxy, "*" allows everyone.<br />By default, only the same user is allowed.'), {depends: [{role: 'server'}], placeholder: 'user1,user2'}],
	[form.Value, 'bind_addr', _('Bind addr'), undefined, {depends: [{role: 'visitor'}]}],
	[form.Value, 'bind_port', _('Bind port'), undefined, {depends: [{role: 'visitor'}]}],
	[form.Value, 'sk', _('Sk')],
];

const pluginConf = [
	[form.ListValue, 'plugin', _('Plugin'), undefined, {values: ['', 'http_proxy', 'socks5', 'unix_domain_socket', 'https2http', 'https2https'], rmempty: true}],
	[form.Value, 'plugin_http_user', _('HTTP user'), undefined, {depends: {plugin: 'http_proxy'}}],
	[form.Value, 'plugin_http_passwd', _('HTTP password'), undefined, {depends: {plugin: 'http_proxy'}}],
	[form.Value, 'plugin_user', _('SOCKS5 user'), undefined, {depends: {plugin: 'socks5'}}],
	[form.Value, 'plugin_passwd', _('SOCKS5 password'), undefined, {depends: {plugin: 'socks5'}}],
	[form.Value, 'plugin_unix_path', _('Unix domain socket path'), undefined, {depends: {plugin: 'unix_domain_socket'}, optional: false, rmempty: false,
		datatype: 'file', placeholder: '/var/run/docker.sock', default: '/var/run/docker.sock'}],
	[form.Value, 'plugin_local_addr', _('Local address'), _('Address and port of the local service.'), {depends: [{plugin: 'https2http'}, {plugin: 'https2https'}], optional: false, rmempty: false, datatype: 'hostport', placeholder: '127.0.0.1:80'}],
	[form.Value, 'plugin_crt_path', _('Certificate'), _('After renewing it, run "/etc/init.d/frpc refresh" to load the new certificate without dropping connections.'), {depends: [{plugin: 'https2http'}, {plugin: 'https2https'}], datatype: 'file'}],
	[form.Value, 'plugin_key_path', _('Private key'), undefined, {depends: [{plugin: 'https2http'}, {plugin: 'https2https'}], datatype: 'file'}],
	[form.Value, 'plugin_host_header_rewrite', _('Host header rewrite'), undefined, {depends: [{plugin: 'https2http'}, {plugin: 'https2https'}]}],
];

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

			const deps = [];
			for (let v of val) {
				const d = {};
				for (let vkey in v)
					d[vkey] = v[vkey];
				for (let od of o.deps) {
					for (let dkey in od) {
						d[dkey] = od[dkey];
					}
				}
				deps.push(d);
			}
			o.deps = deps;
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
	return L.resolveDefault(callServiceList('frpc'), {}).then(function (res) {
		try {
			const service = (res && res.frpc) || (res && res.result && res.result[1] && res.result[1].frpc);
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
		return String.format(spanTemp, 'green', _("frp Client"), _("RUNNING"));

	return String.format(spanTemp, 'red', _("frp Client"), _("NOT RUNNING"));
}

return view.extend({
	render() {
		let m, s, o;

		m = new form.Map('frpc', _('frp Client'));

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
							'click': ui.createHandlerFn(null, () => openAdminUI(adminPortOption))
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

		s.tab('common', _('Common Settings'));
		s.tab('metrics', _('Metrics Settings'));
		s.tab('init', _('Startup Settings'));

		defTabOpts(s, 'common', commonConf, {optional: true});
		defTabOpts(s, 'metrics', metricsConf, {optional: true});

		const adminPortOption = s.getOption('admin_port');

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

		o = s.taboption('init', form.SectionValue, 'init', form.TypedSection, 'init', _('Startup Settings'));
		s = o.subsection;
		s.anonymous = true;
		s.dynamic = true;

		defOpts(s, startupConf);

		s = m.section(form.GridSection, 'conf', _('Proxy Settings'));
		s.anonymous = true;
		s.addremove = true;
		s.sortable = true;
		s.addbtntitle = _('Add new proxy...');

		s.filter = function(section_id) { return section_id !== 'common'; };

		s.tab('general', _('General Settings'));
		s.tab('http', _('HTTP Settings'));
		s.tab('plugin', _('Plugin Settings'));

		o = s.option(form.Flag, 'enabled', _('Enable'));
		o.default = '1';
		o.rmempty = false;
		o.editable = true;
		o.modalonly = false;
		// "pull" imports TOML booleans
		o.cfgvalue = function(section_id) {
			return uci.get('frpc', section_id, 'enabled') === 'false' ? '0' : this.super('cfgvalue', arguments);
		};
		s.option(form.Value, 'name', _('Proxy name')).modalonly = false;
		s.option(form.Value, 'type', _('Proxy type')).modalonly = false;
		s.option(form.Value, 'local_ip', _('Local IP')).modalonly = false;
		s.option(form.Value, 'local_port', _('Local port')).modalonly = false;
		o = s.option(form.Value, 'remote_port', _('Remote port'));
		o.modalonly = false;
		o.depends('type', 'tcp');
		o.depends('type', 'udp');
		o.cfgvalue = function() {
			const v = this.super('cfgvalue', arguments);
			return v && v != '0' ? v : '#';
		};

		defTabOpts(s, 'general', baseProxyConf, {modalonly: true});

		// TCP and UDP
		defTabOpts(s, 'general', bindInfoConf, {optional: true, modalonly: true, depends: [{type: 'tcp'}, {type: 'udp'}]});

		// HTTP and HTTPS
		defTabOpts(s, 'http', domainConf, {optional: true, modalonly: true, depends: [{type: 'http'}, {type: 'https'}]});

		// HTTP
		defTabOpts(s, 'http', httpProxyConf, {optional: true, modalonly: true, depends: {type: 'http'}});

		// STCP, SUDP and XTCP
		defTabOpts(s, 'general', stcpProxyConf, {modalonly: true, depends: [{type: 'stcp'}, {type: 'sudp'}, {type: 'xtcp'}]});

		// Plugin
		defTabOpts(s, 'plugin', pluginConf, {modalonly: true});

		return m.render();
	}
});
