Pod::Spec.new do |s|
  s.name           = 'ExpoMediaControls'
  s.version        = '1.0.0'
  s.summary        = 'Lock screen and notification media controls'
  s.description    = 'Lock screen and notification media controls for Melodify'
  s.author         = 'Melodify'
  s.homepage       = 'https://docs.expo.dev/modules/'
  s.license        = 'MIT'
  s.platforms      = { :ios => '16.4' }
  s.source         = { :git => '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'
  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES' }
  s.source_files = '**/*.{h,m,mm,swift}'
end
