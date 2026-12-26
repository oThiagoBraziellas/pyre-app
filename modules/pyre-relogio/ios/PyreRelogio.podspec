Pod::Spec.new do |s|
  s.name           = 'PyreRelogio'
  s.version        = '1.0.0'
  s.summary        = 'Ponte entre o PYRE e o relógio'
  s.homepage       = 'https://pyre-app-pied.vercel.app'
  s.license        = 'UNLICENSED'
  s.author         = 'Thiago Braziellas'
  s.platforms      = { :ios => '16.4' }
  s.swift_version  = '5.9'
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'
  s.frameworks = 'WatchConnectivity'

  s.source_files = '**/*.swift'
  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES' }
end
