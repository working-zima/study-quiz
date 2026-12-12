import portDrill from './port-drill.json'
import questionsData from './questions.json'
import topicsData from './topics.json'
import appProtocolsMailFileVisuals from './visuals/app-protocols-mail-file.json'
import appProtocolsMgmtSecurityVisuals from './visuals/app-protocols-mgmt-security.json'
import arpVisuals from './visuals/arp.json'
import cloudSdnVisuals from './visuals/cloud-sdn.json'
import diagnosticCommandsVisuals from './visuals/diagnostic-commands.json'
import dnsVisuals from './visuals/dns.json'
import ethernetVisuals from './visuals/ethernet.json'
import httpBasicsVisuals from './visuals/http-basics.json'
import httpCacheVisuals from './visuals/http-cache.json'
import httpCookieVisuals from './visuals/http-cookie.json'
import httpHeadersVisuals from './visuals/http-headers.json'
import httpMessagesVisuals from './visuals/http-messages.json'
import hubSwitchVlanVisuals from './visuals/hub-switch-vlan.json'
import icmpVisuals from './visuals/icmp.json'
import ipAddressTypesVisuals from './visuals/ip-address-types.json'
import ipAddressingVisuals from './visuals/ip-addressing.json'
import ipProtocolVisuals from './visuals/ip-protocol.json'
import linuxAccountsVisuals from './visuals/linux-accounts.json'
import linuxFilesystemVisuals from './visuals/linux-filesystem.json'
import linuxPermissionsVisuals from './visuals/linux-permissions.json'
import linuxProcessBootVisuals from './visuals/linux-process-boot.json'
import linuxServersVisuals from './visuals/linux-servers.json'
import linuxShellVisuals from './visuals/linux-shell.json'
import networkBasicsVisuals from './visuals/network-basics.json'
import networkDevicesVisuals from './visuals/network-devices.json'
import networkSecurityVisuals from './visuals/network-security.json'
import networkTopologyVisuals from './visuals/network-topology.json'
import portsVisuals from './visuals/ports.json'
import protocolsEncapsulationVisuals from './visuals/protocols-encapsulation.json'
import raidStorageVisuals from './visuals/raid-storage.json'
import routingVisuals from './visuals/routing.json'
import tcpConnectionVisuals from './visuals/tcp-connection.json'
import tcpFlowCongestionVisuals from './visuals/tcp-flow-congestion.json'
import tcpRetransmissionVisuals from './visuals/tcp-retransmission.json'
import tcpUdpVisuals from './visuals/tcp-udp.json'
import transmissionMediaVisuals from './visuals/transmission-media.json'
import uriWebServerVisuals from './visuals/uri-web-server.json'
import windowsAdVisuals from './visuals/windows-ad.json'
import windowsAdminToolsVisuals from './visuals/windows-admin-tools.json'
import windowsHypervVisuals from './visuals/windows-hyperv.json'
import windowsServerRolesVisuals from './visuals/windows-server-roles.json'
import wirelessLanVisuals from './visuals/wireless-lan.json'
import type { Question, Topic } from '../../types/content'
import type { Subject } from '../../types/subject'
import type { TopicVisuals } from '../../types/visuals'

// 빈 배열 JSON은 never[]로 잡혀 단언이 필요하다.
export const topics: Topic[] = topicsData as Topic[]
// 네트워크는 4지선다와 예/아니요를 함께 담는다. 문항마다 format을 적는다(ADR-054).
export const questions: Question[] = questionsData as Question[]
export const visualsByTopicId: Record<string, TopicVisuals> = {
  'network-basics': networkBasicsVisuals,
  'protocols-encapsulation': protocolsEncapsulationVisuals,
  'transmission-media': transmissionMediaVisuals,
  'network-topology': networkTopologyVisuals,
  'ethernet': ethernetVisuals,
  'hub-switch-vlan': hubSwitchVlanVisuals,
  'wireless-lan': wirelessLanVisuals,
  'ip-protocol': ipProtocolVisuals,
  'arp': arpVisuals,
  'icmp': icmpVisuals,
  'ip-addressing': ipAddressingVisuals,
  'ip-address-types': ipAddressTypesVisuals,
  'routing': routingVisuals,
  'ports': portsVisuals,
  'tcp-udp': tcpUdpVisuals,
  'tcp-connection': tcpConnectionVisuals,
  'tcp-retransmission': tcpRetransmissionVisuals,
  'tcp-flow-congestion': tcpFlowCongestionVisuals,
  'dns': dnsVisuals,
  'app-protocols-mail-file': appProtocolsMailFileVisuals,
  'app-protocols-mgmt-security': appProtocolsMgmtSecurityVisuals,
  'uri-web-server': uriWebServerVisuals,
  'http-basics': httpBasicsVisuals,
  'http-messages': httpMessagesVisuals,
  'http-headers': httpHeadersVisuals,
  'http-cache': httpCacheVisuals,
  'http-cookie': httpCookieVisuals,
  'network-devices': networkDevicesVisuals,
  'network-security': networkSecurityVisuals,
  'cloud-sdn': cloudSdnVisuals,
  'diagnostic-commands': diagnosticCommandsVisuals,
  'linux-filesystem': linuxFilesystemVisuals,
  'linux-permissions': linuxPermissionsVisuals,
  'linux-shell': linuxShellVisuals,
  'linux-process-boot': linuxProcessBootVisuals,
  'linux-accounts': linuxAccountsVisuals,
  'linux-servers': linuxServersVisuals,
  'windows-ad': windowsAdVisuals,
  'windows-server-roles': windowsServerRolesVisuals,
  'windows-hyperv': windowsHypervVisuals,
  'windows-admin-tools': windowsAdminToolsVisuals,
  'raid-storage': raidStorageVisuals,
}

export const networkSubject: Subject = {
  id: 'network',
  title: '네트워크',
  // 이 과목의 학습 기록이 이 키에 담긴다. 배포한 뒤 바꾸면 진행률·복습 목록이 사라진다.
  progressKey: 'network-quiz.progress',
  topics,
  questions,
  visualsByTopicId,
  hasKeywordQuiz: false,
  // 반복 연습(ADR-061). IP 계산은 데이터 없이 계산 규칙(lib/ip-drill.ts)이 문제를 만든다.
  drill: { ports: portDrill },
}
